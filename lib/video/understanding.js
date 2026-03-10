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
  };
}

/**
 * Placeholder for the external FastAPI server.
 * TEMPORARY: Hits Whisper directly until FastAPI is ready.
 */
export async function callExternalVideoAnalysis(url, { log }) {
  log('TEMPORARY: Calling Whisper directly (FastAPI fallback)...');

  try {
    const result = await runWhisperVideoUnderstanding({ url, log });
    return {
      ...normalizeAnalysisResult(result),
      success: true,
      message: "Direct Whisper analysis completed (FastAPI fallback).",
    };
  } catch (error) {
    log(`Whisper analysis failed: ${error.message}`);
    throw error;
  }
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

  if (whisperFirst) {
    log(`User tier: ${tier}. Using Whisper-first transcript policy.`);
    try {
      const whisperResult = await callExternalVideoAnalysis(url, { log });
      if (hasUsableTranscript(whisperResult)) {
        return normalizeAnalysisResult({
          ...whisperResult,
          processedUrl: url,
          platform,
          source: whisperResult.source || 'video-analyzer-whisper-vision',
        });
      }
    } catch (error) {
      log(`Whisper-first primary failed: ${error.message}`);
    }

    log(`Falling back to Supadata for ${platform}.`);
    const supadataResult = await runSupadataTranscript({ url, platform });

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
    });
  }

  log(`User tier: ${tier}. Using Supadata-first transcript policy.`);
  const result = await runSupadataTranscript({ url, platform });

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
