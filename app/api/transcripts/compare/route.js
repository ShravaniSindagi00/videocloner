import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { execFile } from 'child_process';
import { extractVideoInfo } from '@/lib/utils';
import { generateTranscript } from '@/lib/transcript/transcribe';

export const runtime = 'nodejs';

const execFileAsync = promisify(execFile);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv', '.mov', '.m4v']);

function inferPlatform(url, explicitPlatform) {
  if (explicitPlatform) return explicitPlatform;
  const parsed = extractVideoInfo(url);
  if (parsed?.platform === 'youtube' || parsed?.platform === 'instagram' || parsed?.platform === 'tiktok') {
    return parsed.platform;
  }

  const lower = (url || '').toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('tiktok.com')) return 'tiktok';
  return null;
}

async function runCommand(command, args) {
  await execFileAsync(command, args, { maxBuffer: 1024 * 1024 * 50 });
}

async function findLargestVideoFile(dirPath) {
  const files = await fs.promises.readdir(dirPath);
  const candidates = [];

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!VIDEO_EXTENSIONS.has(ext)) continue;
    const absolutePath = path.join(dirPath, file);
    const stat = await fs.promises.stat(absolutePath);
    candidates.push({ absolutePath, size: stat.size });
  }

  if (candidates.length === 0) {
    throw new Error('No downloaded video file found');
  }

  candidates.sort((a, b) => b.size - a.size);
  return candidates[0].absolutePath;
}

async function transcribeWithWhisper(url) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set');
  }

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'videocloner-whisper-'));
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const outputTemplate = path.join(tempDir, 'video.%(ext)s');
    const cookiesPath = path.join(process.cwd(), 'cookies.txt');
    const ytDlpArgs = [];

    if (fs.existsSync(cookiesPath)) {
      ytDlpArgs.push('--cookies', cookiesPath);
    }

    ytDlpArgs.push(
      '-f',
      'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
      '-o',
      outputTemplate,
      url
    );

    await runCommand('yt-dlp', ytDlpArgs);

    const videoPath = await findLargestVideoFile(tempDir);
    const audioPath = path.join(tempDir, 'audio.wav');

    await runCommand('ffmpeg', [
      '-y',
      '-i',
      videoPath,
      '-vn',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      audioPath,
    ]);

    const makeAudioStream = () => fs.createReadStream(audioPath);
    let modelUsed = 'gpt-4o-transcribe';
    let transcription;

    try {
      transcription = await openai.audio.transcriptions.create({
        file: makeAudioStream(),
        model: 'gpt-4o-transcribe',
      });
    } catch {
      modelUsed = 'whisper-1';
      transcription = await openai.audio.transcriptions.create({
        file: makeAudioStream(),
        model: 'whisper-1',
      });
    }

    return {
      transcript: transcription?.text || '',
      source: modelUsed,
    };
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  }
}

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

    const resolvedPlatform = inferPlatform(url, platform);
    if (!resolvedPlatform) {
      return NextResponse.json(
        { error: 'Could not determine platform. Use YouTube, Instagram, or TikTok URL.' },
        { status: 400 }
      );
    }

    const info = extractVideoInfo(url);
    const videoId = resolvedPlatform === 'youtube' ? info?.id : undefined;

    const [supadataResult, whisperResult] = await Promise.allSettled([
      timeExecution(() => generateTranscript({ url, platform: resolvedPlatform, videoId })),
      timeExecution(() => transcribeWithWhisper(url)),
    ]);

    const payload = {
      success: supadataResult.status === 'fulfilled' || whisperResult.status === 'fulfilled',
      input: { url, platform: resolvedPlatform },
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
            }
          : {
              ok: false,
              error: whisperResult.reason?.message || 'Whisper transcript failed',
            },
    };

    return NextResponse.json(payload, { status: payload.success ? 200 : 500 });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unexpected server error' }, { status: 500 });
  }
}
