import { extractVideoInfo } from '@/lib/utils';
import { generateTranscript } from '@/lib/transcript/transcribe';
import { VideoAnalyzer } from '@/lib/ai/VideoAnalyzer';
import { getTranscriptPipelinePolicy, TRANSCRIPT_FETCH_FAILED_MESSAGE } from '@/lib/transcript/pipeline-policy';

const SUPPORTED_PLATFORMS = new Set(['youtube', 'instagram', 'tiktok']);

function firstHttpUrl(text = '') {
  const match = String(text).match(/https?:\/\/[^\s]+/);
  return match ? match[0] : null;
}

export function inferPlatformFromUrl(url, explicitPlatform) {
  if (explicitPlatform && SUPPORTED_PLATFORMS.has(explicitPlatform)) {
    return explicitPlatform;
  }

  const info = extractVideoInfo(url);
  if (info?.platform && SUPPORTED_PLATFORMS.has(info.platform)) {
    return info.platform;
  }

  const lower = String(url || '').toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('tiktok.com')) return 'tiktok';
  return null;
}

export function resolveProcessingUrl(input, explicitPlatform) {
  const rawUrl = firstHttpUrl(input) || input;
  const info = extractVideoInfo(rawUrl);
  const platform = inferPlatformFromUrl(rawUrl, explicitPlatform);

  if (!platform) return { platform: null, url: rawUrl, info: null };
  if (info?.id) {
    if (platform === 'youtube') {
      return { platform, url: `https://www.youtube.com/watch?v=${info.id}`, info };
    }
    if (platform === 'instagram') {
      return { platform, url: `https://www.instagram.com/reel/${info.id}/`, info };
    }
    if (platform === 'tiktok') {
      return { platform, url: `https://www.tiktok.com/@${info.handle || 'user'}/video/${info.id}`, info };
    }
  }

  return { platform, url: rawUrl, info };
}

function normalizeAnalysisResult(result = {}) {
  const frameAnalysis =
    result.frame_analysis ||
    result.visual_summary ||
    (Array.isArray(result.scene_details)
      ? result.scene_details.map(scene => scene.summary).filter(Boolean).join('\n\n')
      : '');

  const summary = result.summary || result.comprehensive_analysis || '';

  return {
    ...result,
    transcript: result.transcript || result.content || '',
    frame_analysis: frameAnalysis,
    summary,
    visual_summary: result.visual_summary || frameAnalysis,
    comprehensive_analysis: result.comprehensive_analysis || summary,
    processing_meta: result.processing_meta || {},
  };
}

function buildProcessingMeta({
  tier,
  policyMode,
  selectedProvider,
  transcriptProvider,
  visualProvider = null,
  fallbackUsed = false,
  providersAttempted = [],
  analysisDepth,
}) {
  return {
    policy_tier: tier,
    policy_mode: policyMode,
    selected_provider: selectedProvider,
    transcript_provider: transcriptProvider,
    visual_provider: visualProvider,
    fallback_used: fallbackUsed,
    analysis_depth: analysisDepth,
    providers_attempted: providersAttempted,
  };
}

/**
 * Calls the FastAPI video analysis service (Whisper + Vision pipeline).
 *
 * Flow:
 *   1. POST /api/video-analysis/start → receive job_id
 *   2. Poll GET /api/video-analysis/status/{job_id} every 3s
 *   3. Return full analysis when COMPLETED
 *
 * If FastAPI is unreachable or times out, throws so the caller can
 * fall back to Supadata (existing behaviour in processTranscriptPipeline).
 */
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';
const FASTAPI_POLL_INTERVAL_MS = 3000;
const FASTAPI_MAX_WAIT_MS = 15 * 60 * 1000; // 15 minutes hard ceiling

export async function callExternalVideoAnalysis(url, { platform, userId, log }) {
  log(`[FastAPI] Starting video analysis via ${FASTAPI_URL}`);

  // ── 1. Start the job ──────────────────────────────────────────────
  let startRes;
  try {
    startRes = await fetch(`${FASTAPI_URL}/api/video-analysis/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_url: url,
        platform: platform || undefined,
        user_id: userId ? Number(userId) : undefined,
      }),
    });
  } catch (networkErr) {
    log(`[FastAPI] Connection failed: ${networkErr.message}`);
    throw new Error(`FastAPI unreachable: ${networkErr.message}`);
  }

  if (!startRes.ok) {
    const errBody = await startRes.text().catch(() => '');
    log(`[FastAPI] /start returned ${startRes.status}: ${errBody}`);
    throw new Error(`FastAPI /start failed (${startRes.status}): ${errBody}`);
  }

  const startData = await startRes.json();
  const { job_id: jobId, status: startStatus, video_id: videoId } = startData;

  // If FastAPI found it cached already, re-read the full row from DB
  // so the return shape has all populated fields (needed for
  // hasUsableTranscript and the rest of the pipeline).
  if (startStatus === 'ALREADY_CACHED') {
    log(`[FastAPI] Video already analyzed (cached) — video_id=${videoId}`);

    // Re-read the actual cached data from Supabase
    const { supabase } = await import('@/lib/supabase');
    const { data: cached } = await supabase
      .from('video_analysis')
      .select('*')
      .eq('video_id', videoId)
      .maybeSingle();

    if (cached && cached.comprehensive_analysis?.length > 50) {
      return {
        success: true,
        source: 'cached',
        video_id: videoId,
        transcript: cached.transcript || '',
        visual_summary: cached.visual_summary || '',
        comprehensive_analysis: cached.comprehensive_analysis || '',
        audio_summary: cached.audio_summary || '',
        scene_details: cached.scene_details || [],
        hook_analysis: cached.hook_analysis || null,
        structure_analysis: cached.structure_analysis || null,
        style_analysis: cached.style_analysis || null,
        frame_analysis: cached.visual_summary || '',
        summary: cached.comprehensive_analysis || '',
      };
    }

    // Edge case: FastAPI said cached but DB row is gone/incomplete.
    // Throw so processTranscriptPipeline falls back to Supadata.
    log(`[FastAPI] Cache reported but DB row incomplete — falling back`);
    throw new Error('FastAPI cache inconsistency — analysis row missing from DB');
  }

  if (!jobId) {
    throw new Error('FastAPI /start did not return a job_id');
  }

  log(`[FastAPI] Job created: ${jobId} — polling for completion...`);

  // ── 2. Poll until COMPLETED / FAILED / timeout ────────────────────
  const deadline = Date.now() + FASTAPI_MAX_WAIT_MS;
  let lastAction = '';

  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, FASTAPI_POLL_INTERVAL_MS));

    let statusRes;
    try {
      statusRes = await fetch(`${FASTAPI_URL}/api/video-analysis/status/${jobId}`);
    } catch (pollErr) {
      log(`[FastAPI] Poll network error (retrying): ${pollErr.message}`);
      continue; // transient blip — keep polling
    }

    if (!statusRes.ok) {
      log(`[FastAPI] /status returned ${statusRes.status} — retrying`);
      continue;
    }

    const statusData = await statusRes.json();
    const { status, current_action, progress, error_message, result } = statusData;

    // Log progress to server console (visible in Next.js logs)
    if (current_action && current_action !== lastAction) {
      log(`[FastAPI] ${current_action} (${progress || 0}%)`);
      lastAction = current_action;
    }

    if (status === 'COMPLETED') {
      if (!result?.analysis) {
        throw new Error('FastAPI returned COMPLETED but no analysis data');
      }

      const analysis = result.analysis;
      log(`[FastAPI] ✓ Analysis complete | source=${result.source} | ${result.duration_seconds}s`);

      // Return the exact shape that normalizeAnalysisResult and
      // the rest of processTranscriptPipeline / route.js expect.
      return {
        success: true,
        source: result.source || 'video-analyzer-whisper-vision',
        video_id: result.video_id || videoId,
        transcript: analysis.transcript || '',
        audio_summary: analysis.audio_summary || '',
        visual_summary: analysis.visual_summary || '',
        comprehensive_analysis: analysis.comprehensive_analysis || '',
        scene_details: analysis.scene_details || [],
        hook_analysis: analysis.hook_analysis || null,
        structure_analysis: analysis.structure_analysis || null,
        style_analysis: analysis.style_analysis || null,
        frame_analysis: analysis.visual_summary || '',
        summary: analysis.comprehensive_analysis || '',
      };
    }

    if (status === 'FAILED') {
      log(`[FastAPI] ✗ Analysis failed: ${error_message}`);
      throw new Error(error_message || 'FastAPI video analysis failed');
    }

    // PENDING or RUNNING — keep polling
  }

  // If we get here, we timed out
  log(`[FastAPI] ✗ Timed out after ${FASTAPI_MAX_WAIT_MS / 1000}s`);
  throw new Error('FastAPI video analysis timed out');
}

export async function runSupadataTranscript({ url, platform }) {
  const resolved = resolveProcessingUrl(url, platform);
  if (!resolved.platform) {
    throw new Error('Could not determine platform. Use YouTube, Instagram, or TikTok URL.');
  }

  return generateTranscript({
    url: resolved.url,
    platform: resolved.platform,
    videoId: resolved.platform === 'youtube' ? resolved.info?.id : undefined,
  });
}

function hasUsableTranscript(result) {
  const transcript = String(result?.transcript || '').trim();
  if (!transcript) return false;

  const lower = transcript.toLowerCase();
  return !(
    lower.includes('transcript not available') ||
    lower.includes('could not fetch youtube transcript') ||
    lower.includes('timed out')
  );
}

/**
 * Main entry point for deciding transcription pipeline based on plan.
 */
export async function processTranscriptPipeline({ url, platform, userId, log }) {
  const { tier, whisperFirst } = await getTranscriptPipelinePolicy(userId);
  const providersAttempted = [];
  const policyMode = whisperFirst ? 'whisper_first' : 'supadata_first';

  if (whisperFirst) {
    log(`User tier: ${tier}. Using Whisper-first transcript policy.`);
    try {
      const whisperResult = await callExternalVideoAnalysis(url, { platform, userId, log });
      providersAttempted.push({
        provider: whisperResult.source || 'video-analyzer-whisper-vision',
        status: hasUsableTranscript(whisperResult) ? 'succeeded' : 'empty_transcript',
        kind: 'full_analysis',
      });
      if (hasUsableTranscript(whisperResult)) {
        return normalizeAnalysisResult({
          ...whisperResult,
          processedUrl: url,
          platform,
          source: whisperResult.source || 'video-analyzer-whisper-vision',
          processing_meta: buildProcessingMeta({
            tier,
            policyMode,
            selectedProvider: whisperResult.source || 'video-analyzer-whisper-vision',
            transcriptProvider: whisperResult.source || 'video-analyzer-whisper-vision',
            visualProvider: whisperResult.source || 'video-analyzer-whisper-vision',
            fallbackUsed: false,
            providersAttempted,
            analysisDepth: 'full',
          }),
        });
      }
    } catch (error) {
      providersAttempted.push({
        provider: 'video-analyzer-whisper-vision',
        status: 'failed',
        kind: 'full_analysis',
        error: error.message,
      });
      log(`Whisper-first primary failed: ${error.message}`);
    }

    log(`Falling back to Supadata for ${platform}.`);
    const supadataResult = await runSupadataTranscript({ url, platform });
    providersAttempted.push({
      provider: supadataResult.source || 'supadata',
      status: hasUsableTranscript(supadataResult) ? 'succeeded' : 'empty_transcript',
      kind: 'transcript',
    });

    if (!hasUsableTranscript(supadataResult)) {
      throw new Error(TRANSCRIPT_FETCH_FAILED_MESSAGE);
    }

    return normalizeAnalysisResult({
      ...supadataResult,
      source: supadataResult.source || 'supadata',
      processedUrl: url,
      platform,
      audio_summary: supadataResult.audio_summary || '',
      frame_analysis: supadataResult.frame_analysis || supadataResult.visual_summary || '',
      summary: supadataResult.summary || supadataResult.transcript || '',
      processing_meta: buildProcessingMeta({
        tier,
        policyMode,
        selectedProvider: supadataResult.source || 'supadata',
        transcriptProvider: supadataResult.source || 'supadata',
        fallbackUsed: true,
        providersAttempted,
        analysisDepth: 'transcript_only',
      }),
    });
  }

  log(`User tier: ${tier}. Using Supadata-first transcript policy.`);
  const result = await runSupadataTranscript({ url, platform });
  providersAttempted.push({
    provider: result.source || 'supadata',
    status: hasUsableTranscript(result) ? 'succeeded' : 'empty_transcript',
    kind: 'transcript',
  });

  if (!hasUsableTranscript(result)) {
    log(`Supadata transcript unavailable for ${platform}. No Whisper fallback allowed.`);
    throw new Error(TRANSCRIPT_FETCH_FAILED_MESSAGE);
  }

  return normalizeAnalysisResult({
    ...result,
    source: result.source || 'supadata',
    processedUrl: url,
    platform: platform,
    audio_summary: result.audio_summary || '',
    frame_analysis: result.frame_analysis || result.visual_summary || '',
    summary: result.summary || result.transcript || '',
    processing_meta: buildProcessingMeta({
      tier,
      policyMode,
      selectedProvider: result.source || 'supadata',
      transcriptProvider: result.source || 'supadata',
      fallbackUsed: false,
      providersAttempted,
      analysisDepth: 'transcript_only',
    }),
  });
}

// Keeping legacy for now to avoid breaking existing imports immediately, 
// but it will internally use the new pipeline or be removed later.
export async function runWhisperVideoUnderstanding({ url, platform, log, forceFullAnalysis = true }) {
  const resolved = resolveProcessingUrl(url, platform);
  if (!resolved.url) {
    throw new Error('A valid URL is required');
  }

  const analyzer = new VideoAnalyzer(log || (() => { }));
  const result = await analyzer.analyze(resolved.url, {
    forceFullAnalysis,
    persistArtifacts: true,
  });

  return normalizeAnalysisResult({
    ...result,
    source: 'video-analyzer-whisper-vision',
    processedUrl: resolved.url,
    platform: resolved.platform,
  });
}
