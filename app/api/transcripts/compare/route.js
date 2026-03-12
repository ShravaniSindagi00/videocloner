import { NextResponse } from 'next/server';
import { resolveProcessingUrl, runSupadataTranscript, runWhisperVideoUnderstanding } from '@/lib/video/understanding';

export const runtime = 'nodejs';

async function timeExecution(task) {
  const start = Date.now();
  const result = await task();
  return { result, elapsedMs: Date.now() - start };
}

export async function POST(req) {
  try {
    const { url, platform } = await req.json();

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'A valid URL is required' }, { status: 400 });
    }

    const resolved = resolveProcessingUrl(url, platform);
    const resolvedPlatform = resolved.platform;
    if (!resolvedPlatform) {
      return NextResponse.json(
        { error: 'Could not determine platform. Use YouTube, Instagram, or TikTok URL.' },
        { status: 400 }
      );
    }

    const whisperLogs = [];
    const logCollector = (m) => {
      console.log(`[WhisperCompareLog] ${m}`);
      whisperLogs.push(`[${new Date().toISOString()}] ${m}`);
    };

    const [supadataResult, whisperResult] = await Promise.allSettled([
      timeExecution(() => runSupadataTranscript({ url: resolved.url, platform: resolvedPlatform })),
      timeExecution(() =>
        runWhisperVideoUnderstanding({
          url: resolved.url,
          platform: resolvedPlatform,
          log: logCollector,
        })
      ),
    ]);

    const payload = {
      success: supadataResult.status === 'fulfilled' || whisperResult.status === 'fulfilled',
      input: { url: resolved.url, platform: resolvedPlatform },
      supadata:
        supadataResult.status === 'fulfilled'
          ? {
            ok: true,
            transcript: supadataResult.value.result.transcript || '',
            source: supadataResult.value.result.source || 'unknown',
            elapsedMs: supadataResult.value.elapsedMs,
          }
          : {
            ok: false,
            error: supadataResult.reason?.message || 'Supadata transcript failed',
          },
      whisper:
        whisperResult.status === 'fulfilled'
          ? {
            ok: true,
            transcript: whisperResult.value.result.transcript || '',
            source: whisperResult.value.result.source || 'whisper',
            elapsedMs: whisperResult.value.elapsedMs,
            logs: whisperLogs,
            visualSummary: whisperResult.value.result.visual_summary || '',
            audioSummary: whisperResult.value.result.audio_summary || '',
            whatIsHappening: whisperResult.value.result.comprehensive_analysis || '',
            sceneDetails: whisperResult.value.result.scene_details || [],
            hookAnalysis: whisperResult.value.result.hook_analysis || null,
            structureAnalysis: whisperResult.value.result.structure_analysis || null,
            styleAnalysis: whisperResult.value.result.style_analysis || null,
            artifactsPath: whisperResult.value.result.artifacts_path || null,
          }
          : {
            ok: false,
            error: whisperResult.reason?.message || 'Whisper transcript failed',
            logs: whisperLogs,
          },
    };

    return NextResponse.json(payload, { status: payload.success ? 200 : 500 });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unexpected server error' }, { status: 500 });
  }
}
