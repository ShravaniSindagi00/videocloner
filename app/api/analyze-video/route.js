import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { VideoAnalyzer } from '@/lib/ai/VideoAnalyzer'

const LOGS_ROOT = path.join(process.cwd(), 'logs', 'video-analysis')

export async function POST(req) {
  const body = await req.json()
  const videoUrl = body?.url

  if (!videoUrl) {
    return NextResponse.json(
      {
        success: false,
        error: 'Missing "url" in request body',
      },
      { status: 400 }
    )
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  fs.mkdirSync(LOGS_ROOT, { recursive: true })
  const logFile = path.join(LOGS_ROOT, `${timestamp}.log`)

  const log = (msg) => {
    const line = `[${new Date().toISOString()}] ${msg}`
    console.log(line)
    fs.appendFileSync(logFile, line + '\n')
  }

  log(`Received video URL: ${videoUrl}`)

  const analyzer = new VideoAnalyzer(log)
  const description = await analyzer.analyze(videoUrl)

  const response = {
    success: true,
    url: videoUrl,
    description,
  }

  log('Final API response:')
  log(JSON.stringify(response, null, 2))

  return NextResponse.json(response)
}
