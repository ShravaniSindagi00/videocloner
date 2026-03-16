import { NextResponse } from 'next/server';
import { writeFile, mkdir, unlink, copyFile } from 'fs/promises';
import { Readable } from 'stream';
import Busboy from 'busboy';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import OpenAI from 'openai';
import crypto from 'crypto';
import fs from 'fs';
import { FFMPEG_PATH, FFPROBE_PATH } from '@/lib/video/config';
import { requireAuth } from '@/lib/server-auth';
import { uploadToSupabase, getPublicUrl } from '@/lib/storage-server';
import { TOKEN_COSTS } from '@/lib/tokens/costs';
import { supabase } from '@/lib/supabase';

const execAsync = promisify(exec);

function formatSrtTime(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const ms = Math.floor((totalSeconds % 1) * 1000);

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const userId = auth.userId;

  const reqId = crypto.randomBytes(8).toString('hex');
  
  // Create temp directories if they don't exist
  const tempDir = join(process.cwd(), 'temp_uploads');
  const publicOutDir = join(process.cwd(), 'public', 'temp_captions');
  
  try {
    await mkdir(tempDir, { recursive: true });
    await mkdir(publicOutDir, { recursive: true });
  } catch (e) {
    console.warn("Could not create directories", e);
  }

  const inputVideoPath = join(tempDir, `${reqId}_input.mp4`);
  const audioPath = join(tempDir, `${reqId}_audio.mp3`);
  const srtPath = join(tempDir, `${reqId}_captions.srt`);
  const outputVideoPath = join(publicOutDir, `${reqId}_output.mp4`);
  
  // Use a relative path for the subtitles filter to avoid Windows drive letter colon issues (e.g. C:)
  const relativeSrtPath = `temp_uploads/${reqId}_captions.srt`.replace(/\\/g, '/');

  // Helper for immediate cleanup
  const cleanup = async () => {
    try {
        await Promise.all([
            unlink(inputVideoPath).catch(() => {}),
            unlink(audioPath).catch(() => {}),
            unlink(srtPath).catch(() => {}),
            unlink(outputVideoPath).catch(() => {})
        ]);
        console.log(`[${reqId}] Local cleanup complete.`);
    } catch (e) {
        console.error(`[${reqId}] Cleanup error:`, e);
    }
  };

  try {
    const headers = Object.fromEntries(request.headers.entries());
    let fileSaved = false;
    let selectedStyle = 'tiktok';
    let originalFilename = 'video.mp4';

    await new Promise((resolve, reject) => {
      try {
        const bb = Busboy({ headers });
        let writePromises = [];
        
        bb.on('field', (name, val) => {
          if (name === 'style') {
            selectedStyle = val;
          }
        });
        
        bb.on('file', (name, file, info) => {
          if (name === 'video') {
            originalFilename = info.filename;
            const saveTo = fs.createWriteStream(inputVideoPath);
            file.pipe(saveTo);
            
            const writePromise = new Promise((res, rej) => {
                saveTo.on('finish', () => { fileSaved = true; res(); });
                saveTo.on('error', rej);
            });
            writePromises.push(writePromise);
          } else {
            file.resume();
          }
        });
        
        bb.on('close', async () => {
             try {
                await Promise.all(writePromises);
                resolve();
             } catch(e) { reject(e); }
        });
        bb.on('error', reject);
        
        const reqStream = Readable.fromWeb(request.body);
        reqStream.pipe(bb);
      } catch (err) {
        reject(err);
      }
    });

    if (!fileSaved) {
      return NextResponse.json({ error: 'No video file provided' }, { status: 400 });
    }

    console.log(`[${reqId}] Video saved to ${inputVideoPath}`);

    // Step 2: Validate duration (Max 3 minutes)
    console.log(`[${reqId}] Validating video duration...`);
    let duration = 0;
    try {
      const { stdout } = await execAsync(`"${FFPROBE_PATH}" -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${inputVideoPath}"`);
      duration = parseFloat(stdout.trim());
      if (duration > 180) {
        console.warn(`[${reqId}] Video too long: ${duration}s`);
        await cleanup();
        return NextResponse.json(
          { error: 'Video exceeds 3-minute duration limit. Please upload a shorter video.' },
          { status: 400 }
        );
      }
      console.log(`[${reqId}] Duration check passed: ${duration.toFixed(2)}s`);
    } catch (e) {
      console.error(`[${reqId}] Duration check failed:`, e);
      // We continue anyway, but log it. If it's truly unreadable, subsequent steps will fail.
    }

    // Step 3: Check for audio stream
    console.log(`[${reqId}] Checking for audio stream...`);
    let hasAudio = false;
    let transcription = null;
    try {
      const { stdout } = await execAsync(`"${FFPROBE_PATH}" -v error -show_entries stream=codec_type -select_streams a:0 -of default=noprint_wrappers=1:nokey=1 "${inputVideoPath}"`);
      if (stdout.trim()) {
        hasAudio = true;
      }
    } catch (e) {
      console.log(`[${reqId}] No audio found or error checking stream.`);
    }

    if (!hasAudio) {
      console.log(`[${reqId}] No audio stream. Skipping captions.`);
      await copyFile(inputVideoPath, outputVideoPath);
    } else {
        // Step 3: Extract audio
        console.log(`[${reqId}] Extracting audio...`);
        await execAsync(`"${FFMPEG_PATH}" -y -i "${inputVideoPath}" -vn -acodec libmp3lame -q:a 2 "${audioPath}"`);

        // Step 4: Transcribe
        console.log(`[${reqId}] Transcribing audio...`);
        transcription = await openai.audio.transcriptions.create({
          file: fs.createReadStream(audioPath),
          model: 'whisper-1',
          response_format: 'verbose_json',
          timestamp_granularities: ['word']
        });

        if (!transcription || !transcription.words || transcription.words.length === 0) {
          console.log(`[${reqId}] No words transcribed.`);
          await copyFile(inputVideoPath, outputVideoPath);
        } else {
            // Step 5: Deduct Tokens
            console.log(`[${reqId}] Calculating token cost...`);
            const wordCount = transcription.words.length;
            const totalCost = (TOKEN_COSTS.MAGIC_CAPTIONS_BASE || 2) + 
                              Math.ceil(duration / 30) * (TOKEN_COSTS.MAGIC_CAPTIONS_PER_30S || 1) + 
                              Math.ceil(wordCount / 50) * (TOKEN_COSTS.MAGIC_CAPTIONS_PER_50_WORDS || 1);
            
            console.log(`[${reqId}] Token Cost: ${totalCost} (Duration: ${duration}s, Words: ${wordCount})`);
            
            // Check balance
            const { data: tokenData } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', userId)
                .single();

            const currentBalance = tokenData?.balance || 0;
            if (currentBalance < totalCost) {
                console.warn(`[${reqId}] Insufficient tokens: ${currentBalance} available, ${totalCost} needed.`);
                throw new Error(`Insufficient tokens. You need ${totalCost} tokens but have ${currentBalance}.`);
            }

            const { error: rpcError } = await supabase.rpc('increment_balance', {
                uid: userId,
                amount: -totalCost
            });

            if (rpcError) {
                console.error(`[${reqId}] RPC Deduction error:`, rpcError);
                throw new Error('Token deduction failed. Please try again later.');
            }

            // Log transaction
            await supabase.from('credit_transactions').insert({
                user_id: userId,
                action: 'MAGIC_CAPTIONS',
                amount: -totalCost,
                description: `Magic Captions: ${duration.toFixed(1)}s, ${wordCount} words`,
                metadata: { duration, wordCount, reqId }
            });

            // Step 6: Create SRT
            let srtContent = '';
            let counter = 1;
            let currentChunk = [];
            let chunkStartTime = 0;
            
            for (let i = 0; i < transcription.words.length; i++) {
                const wordInfo = transcription.words[i];
                if (currentChunk.length === 0) chunkStartTime = wordInfo.start;
                currentChunk.push(wordInfo.word.trim());
                const isPunctuation = /[.!?]$/.test(wordInfo.word.trim());
                if (currentChunk.length >= 2 || isPunctuation || i === transcription.words.length - 1) {
                    srtContent += `${counter}\n${formatSrtTime(chunkStartTime)} --> ${formatSrtTime(wordInfo.end)}\n${currentChunk.join(' ')}\n\n`;
                    counter++;
                    currentChunk = [];
                }
            }
            await writeFile(srtPath, srtContent);

            // Step 6: Burn Subtitles
            const finalStyle = selectedStyle.toLowerCase().trim();
            const stylePresets = {
                tiktok: "'FontName=Impact,FontSize=28,PrimaryColour=&H0000FFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=3,Shadow=1,MarginV=30'",
                clean: "'FontName=Arial,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1,Shadow=1,MarginV=30'",
                bold: "'FontName=Verdana,FontSize=26,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=4,Shadow=0,MarginV=40'",
                aesthetic: "'FontName=Comic Sans MS,FontSize=24,PrimaryColour=&H00EEDDFF,OutlineColour=&H008855CC,BorderStyle=1,Outline=2,Shadow=0,MarginV=35'"
            };
            const forceStyle = stylePresets[finalStyle] || stylePresets['tiktok'];
            await execAsync(`"${FFMPEG_PATH}" -y -i "${inputVideoPath}" -vf "subtitles=${relativeSrtPath}:force_style=${forceStyle}" -c:v libx264 -c:a copy "${outputVideoPath}"`);
        }
    }

    // Step 7: Upload to Supabase Storage
    console.log(`[${reqId}] Uploading to Supabase Storage...`);
    const destinationPath = `outputs/${userId}/${reqId}_output.mp4`;
    const { error: uploadError } = await uploadToSupabase(outputVideoPath, 'videos', destinationPath);
    
    if (uploadError) {
        throw new Error(`Failed to upload to storage: ${uploadError.message}`);
    }

    const publicUrl = getPublicUrl('videos', destinationPath);

    // Step 8: Save to Database
    console.log(`[${reqId}] Saving record to database...`);
    const { error: dbError } = await supabase
      .from('captions_videos')
      .insert({
        user_id: userId,
        video_url: publicUrl,
        storage_path: destinationPath,
        original_filename: originalFilename,
        style: selectedStyle,
        transcript: transcription?.text || ''
      });

    if (dbError) {
        console.error(`[${reqId}] DB Error:`, dbError);
        // We continue since the video is already uploaded and we can return the URL
    }

    // Final Step: Cleanup and Return
    await cleanup();
    return NextResponse.json({ success: true, videoUrl: publicUrl });
  } catch (error) {
    console.error(`[${reqId}] Error processing video:`, error);
    await cleanup();
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
