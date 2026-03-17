import fs from 'fs'
import path from 'path'
import { exec } from 'child_process'
import OpenAI from 'openai'
import { BlueprintEngine } from '../blueprint-engine.js'
import { getVideoDuration } from '../utils.js'
import { FFMPEG_PATH, FFPROBE_PATH } from '../video/config.js'

/* ===================== CONFIG ===================== */

const ROOT = process.cwd()

const TEMP_ROOT = path.join(ROOT, 'temp', 'video-analysis')
const FRAMES_DIR = path.join(TEMP_ROOT, 'frames')
const AUDIO_PATH = path.join(TEMP_ROOT, 'audio.wav')
const DEBUG_RUNS_ROOT = path.join(ROOT, 'temp', 'whisper-runs')

const MIN_FRAMES = 12
const MAX_FRAMES = 24
const CHUNK_SIZE = 4

/* ================================================= */

export class VideoAnalyzer {
  constructor(log) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set')
    }

    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    this.log = log
    this.videoPath = null
  }

  /* ===================== ENTRY ===================== */

  async analyze(videoUrl, options = {}) {
    const { forceFullAnalysis = false, persistArtifacts = false } = options
    try {
      this.logSection('VIDEO ANALYSIS START')
      this.log(`Video URL: ${videoUrl}`)
      this.log(`Force full analysis: ${forceFullAnalysis}`)
      this.log(`Persist artifacts: ${persistArtifacts}`)

      this.prepareTemp()

      await this.download(videoUrl)

      const transcript = await this.extractAndTranscribeAudio()

      await this.normalizeVideo()

      const frames = await this.extractFrames()

      const visualData = await this.analyzeFrames(frames)
      // visualData is now an array of objects { chunkIndex, timeRange, summary }

      const { final, audioSummary, hookAnalysis, structureAnalysis, styleAnalysis } = await this.combine(visualData, transcript)
      const artifactsPath = persistArtifacts ? this.persistRunArtifacts(videoUrl) : null

      this.logSection('VIDEO ANALYSIS END')

      return {
        visual_summary: visualData.map(v => v.summary).join('\n\n'), // Keep compatinility
        scene_details: visualData, // RAW DATA
        transcript: transcript,
        audio_summary: audioSummary,
        comprehensive_analysis: final,
        hook_analysis: hookAnalysis,
        structure_analysis: structureAnalysis,
        style_analysis: styleAnalysis,
        artifacts_path: artifactsPath,
      }
    } finally {
      if (!persistArtifacts) {
        this.log('Cleaning up temporary artifacts...')
        await this.cleanup()
      }
    }
  }

  async cleanup() {
    try {
      if (fs.existsSync(TEMP_ROOT)) {
        // Using rmSync with recursive instead of manual loop for simplicity and reliability
        fs.rmSync(TEMP_ROOT, { recursive: true, force: true })
        this.log('Temporary directory cleared.')
      }
    } catch (e) {
      this.log(`Cleanup error: ${e.message}`)
    }
  }

  /* ===================== TEMP ===================== */

  prepareTemp() {
    this.logSection('TEMP SETUP')

    if (fs.existsSync(TEMP_ROOT)) {
      fs.rmSync(TEMP_ROOT, { recursive: true, force: true })
      this.log('Previous temp directory cleared')
    }

    fs.mkdirSync(FRAMES_DIR, { recursive: true })
    this.log(`Temp directory ready at ${TEMP_ROOT}`)
  }

  /* ===================== DOWNLOAD ===================== */

  async download(url) {
    this.logSection('VIDEO DOWNLOAD')

    // Force mp4 extension for output to simplify detection, but let yt-dlp merge
    const outputTemplate = path.join(TEMP_ROOT, 'video.%(ext)s')

    // Added explicit progressive fallback and merge format to avoid audio-only outputs.
    // Simplified but robust format selection. 
    // We aim for mp4 but prioritize getting BOTH video and audio.
    await run(
      `yt-dlp --cookies cookies.txt ` +
      `-f "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv+ba/b" ` +
      `--merge-output-format mp4 ` +
      `-o "${outputTemplate}" "${url}"`,
      this.log
    )

    const files = fs.readdirSync(TEMP_ROOT)

    // Filter for video files, ignoring small headers/dash segments if they linger (rare with default yt-dlp cleanup)
    // Filter for video files, ignoring small headers/dash segments if they linger
    const videoFiles = files.filter(f =>
      ['.mp4', '.webm', '.mkv', '.mov'].some(ext => f.endsWith(ext)) &&
      !f.startsWith('normalized') &&
      fs.statSync(path.join(TEMP_ROOT, f)).size > 1024 * 50 // Ignore tiny files < 50KB
    )

    if (videoFiles.length === 0) {
      const audioOnlyFiles = files.filter(f => ['.m4a', '.mp3', '.aac', '.wav'].some(ext => f.endsWith(ext)))
      if (audioOnlyFiles.length > 0) {
        throw new Error(`Video download returned audio-only file(s): ${audioOnlyFiles.join(', ')}`)
      }
      throw new Error('Video download failed: no video file found')
    }

    // Pick the largest file if multiple found (avoiding partial segments)
    const sortedFiles = videoFiles.map(f => ({
      name: f,
      size: fs.statSync(path.join(TEMP_ROOT, f)).size
    })).sort((a, b) => b.size - a.size)

    const videoFile = sortedFiles[0].name
    this.videoPath = path.join(TEMP_ROOT, videoFile)

    this.log(`Downloaded video file: ${videoFile} (${(sortedFiles[0].size / 1024 / 1024).toFixed(2)} MB)`)
  }

  /* ===================== AUDIO ===================== */

  async extractAndTranscribeAudio() {
    this.logSection('AUDIO PROCESSING')

    await run(
      `"${FFMPEG_PATH}" -y -i "${this.videoPath}" -vn -acodec pcm_s16le -ar 16000 -ac 1 "${AUDIO_PATH}"`,
      this.log
    )

    this.log('Audio extracted successfully')
    this.log('Starting transcription')

    // NOTE: createReadStream should be created fresh for each request attempt
    // because streams cannot be reused after reading.
    const makeAudioStream = () => fs.createReadStream(AUDIO_PATH)

    let res
    try {
      res = await this.openai.audio.transcriptions.create({
        file: makeAudioStream(),
        model: 'gpt-4o-transcribe',
      })
    } catch (e) {
      this.log('⚠️ gpt-4o-transcribe failed, falling back to whisper-1')
      this.log(`Reason: ${e?.message || e}`)
      res = await this.openai.audio.transcriptions.create({
        file: makeAudioStream(),
        model: 'whisper-1',
      })
    }

    const transcript = res.text || ''

    if (transcript.trim()) {
      this.log('Transcript:')
      this.log(transcript)
    } else {
      this.log('Transcript is empty or not detected')
    }

    return transcript
  }

  /* ===================== NORMALIZATION ===================== */

  async normalizeVideo() {
    this.logSection('VIDEO NORMALIZATION')

    const normalizedPath = path.join(TEMP_ROOT, 'normalized.mp4')

    await run(
      `"${FFMPEG_PATH}" -y -i "${this.videoPath}" -an -c:v libx264 -pix_fmt yuv420p "${normalizedPath}"`,
      this.log
    )

    this.videoPath = normalizedPath

    this.log('Video normalized to H.264 / yuv420p')
  }

  /* ===================== FRAMES ===================== */

  async extractFrames() {
    this.logSection('FRAME EXTRACTION')

    await run(
      `"${FFMPEG_PATH}" -y -i "${this.videoPath}" ` +
      `-vf "select=gt(scene\\,0.15)" ` +
      `-fps_mode vfr -c:v png "${FRAMES_DIR}/scene_%03d.png"`,
      this.log
    )

    let frames = this.getFrames()
    this.log(`Scene-based frames found: ${frames.length}`)

    if (frames.length < MIN_FRAMES) {
      this.log(`Too few frames (<${MIN_FRAMES}). Applying time-based sampling`)

      await run(
        `"${FFMPEG_PATH}" -y -i "${this.videoPath}" ` +
        `-vf fps=0.5 -c:v png "${FRAMES_DIR}/time_%03d.png"`,
        this.log
      )

      frames = this.getFrames()
      this.log(`Frames after fallback sampling: ${frames.length}`)
    }

    if (frames.length > MAX_FRAMES) {
      const step = Math.ceil(frames.length / MAX_FRAMES)
      frames = frames.filter((_, i) => i % step === 0)
      this.log(`Frames reduced to ${frames.length} for efficiency`)
    }

    this.log('Final frames selected:')
    frames.forEach(f => this.log(`  ${f}`))

    return frames
  }

  /* ===================== VISUAL ANALYSIS ===================== */

  async analyzeFrames(frames) {
    this.logSection('VISUAL ANALYSIS')

    const chunks = []
    for (let i = 0; i < frames.length; i += CHUNK_SIZE) {
      chunks.push(frames.slice(i, i + CHUNK_SIZE))
    }

    this.log(`Total visual chunks: ${chunks.length}`)

    const summaries = []

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      this.log(`Analyzing chunk ${i + 1}/${chunks.length}`)
      this.log(`Frames:`)
      chunk.forEach(f => this.log(`  ${f}`))

      const content = [
        {
          type: 'input_text',
          text:
            'These are consecutive frames from a video. ' +
            'Describe clearly and factually what is happening visually.',
        },
      ]

      for (const frame of chunk) {
        const img = fs.readFileSync(path.join(FRAMES_DIR, frame))
        content.push({
          type: 'input_image',
          image_url: `data:image/png;base64,${img.toString('base64')}`,
        })
      }

      const res = await this.openai.responses.create({
        model: 'gpt-4o',
        input: [{ role: 'user', content }],
      })

      const summary = res.output_text || ''

      this.log(`Chunk ${i + 1} summary:`)
      this.log(summary)

      summaries.push({
        chunkIndex: i,
        timeRange: `Chunk ${i + 1}`, // We could be more precise if we tracked frame timestamps
        summary: summary
      })
    }

    return summaries
  }

  /* ===================== FINAL ===================== */

  async combine(visualChunks, audio) {
    this.logSection('FINAL SYNTHESIS')

    // Join visual chunks for the prompt context
    const visualText = visualChunks.map(c => `[${c.timeRange}] ${c.summary}`).join('\n\n');

    const res = await this.openai.responses.create({
      model: 'gpt-4o',
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text:
                `VISUAL OBSERVATIONS:\n${visualText}\n\n` +
                `AUDIO CONTENT:\n${audio}\n\n` +
                `Task 1: Summarize the audio content briefly.\n` +
                `Task 2: Explain clearly what this video is about combining both visual and audio.\n\n` +
                `Output Format:\n` +
                `AUDIO_SUMMARY: [Summary]\n` +
                `COMPREHENSIVE: [Explanation]\n` +
                `HOOK_ANALYSIS: {"type": "type of hook", "description": "how they did it", "effectiveness": 1-10}\n` +
                `STRUCTURE_ANALYSIS: {"pattern": "pattern name", "sections": ["intro", "meat", "outro"]}\n` +
                `STYLE_ANALYSIS: {"tone": "tone description", "pacing": "fast/slow", "vibe": "vibe description"}`,
            },
          ],
        },
      ],
    })

    const output = res.output_text || ''

    // Parse the output
    let audioSummary = ''
    let final = output
    let hookAnalysis = null
    let structureAnalysis = null
    let styleAnalysis = null

    if (output.includes('AUDIO_SUMMARY:') && output.includes('COMPREHENSIVE:')) {
      const parts = output.split('COMPREHENSIVE:')
      audioSummary = parts[0].replace('AUDIO_SUMMARY:', '').trim()

      const rest = parts[1]
      const hookParts = rest.split('HOOK_ANALYSIS:')
      const structParts = (hookParts[1] || '').split('STRUCTURE_ANALYSIS:')
      const styleParts = (structParts[1] || '').split('STYLE_ANALYSIS:')

      final = hookParts[0].trim()

      try {
        hookAnalysis = JSON.parse(structParts[0].trim())
      } catch (e) {
        hookAnalysis = { content: structParts[0].trim() }
      }

      try {
        structureAnalysis = JSON.parse(styleParts[0].trim())
      } catch (e) {
        structureAnalysis = { content: styleParts[0].trim() }
      }

      try {
        styleAnalysis = JSON.parse(styleParts[1].trim())
      } catch (e) {
        styleAnalysis = { content: styleParts[1].trim() }
      }
    }

    this.log('Final explanation:')
    this.log(final)

    return { final, audioSummary, hookAnalysis, structureAnalysis, styleAnalysis }
  }

  /* ===================== UTILS ===================== */

  getFrames() {
    return fs
      .readdirSync(FRAMES_DIR)
      .filter(f => f.endsWith('.png'))
      .sort()
  }

  logSection(title) {
    // Hidden from frontend but logged to server console
    this.log(title)
  }

  persistRunArtifacts(videoUrl) {
    const safeName = (videoUrl || 'video')
      .replace(/^https?:\/\//, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .slice(0, 80)
    const folderName = `${new Date().toISOString().replace(/[:.]/g, '-')}_${safeName}`
    const targetPath = path.join(DEBUG_RUNS_ROOT, folderName)

    fs.mkdirSync(DEBUG_RUNS_ROOT, { recursive: true })
    fs.cpSync(TEMP_ROOT, targetPath, { recursive: true })
    this.log(`Artifacts persisted to: ${targetPath}`)
    return targetPath
  }
}

/* ===================== RUNNER ===================== */

function run(cmd, log) {
  log('Command:')
  log(cmd)

  return new Promise((resolve, reject) => {
    exec(cmd, { maxBuffer: 1024 * 1024 * 50 }, (err, stdout, stderr) => {
      if (err) {
        log('❌ Command failed')

        // Node error object details
        log('--- ERROR OBJECT ---')
        log(`message: ${err.message}`)
        if (err.code !== undefined) log(`code: ${err.code}`)
        if (err.signal !== undefined) log(`signal: ${err.signal}`)
        if (err.killed !== undefined) log(`killed: ${err.killed}`)

        // Sometimes stdout has useful output too
        if (stdout && stdout.trim()) {
          log('--- STDOUT ---')
          log(stdout.trim())
        }

        if (stderr && stderr.trim()) {
          log('--- STDERR ---')
          log(stderr.trim())
        } else {
          log('--- STDERR ---')
          log('(empty)')
        }

        log('---------------------')

        reject(err) // reject actual error object
      } else {
        if (stdout && stdout.trim()) log(stdout.trim())

        // ffmpeg sometimes prints progress to stderr even on success
        if (stderr && stderr.trim()) {
          log('--- STDERR (non-fatal) ---')
          log(stderr.trim())
        }

        resolve(stdout)
      }
    })
  })
}
