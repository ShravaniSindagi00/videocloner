import { NextResponse } from 'next/server';
import { VideoAnalyzer } from '@/lib/ai/VideoAnalyzer';
import { supabase } from '@/lib/supabase';
import { extractVideoInfo } from '@/lib/utils';
import fs from 'fs';
import path from 'path';

// Helper to log consistent format
const log = (msg) => console.log(`[AnalyzeAPI] ${msg}`);

export async function POST(req) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    log(`Received request for: ${url}`);

    // 1. Extract Video Info
    const info = extractVideoInfo(url);
    if (!info || !info.id) {
        return NextResponse.json({ error: 'Could not extract valid video ID' }, { status: 400 });
    }

    const videoId = info.id;
    const platform = info.platform;
    log(`Identified: ${platform} | ID: ${videoId}`);

    // 2. Check Cache (Supabase)
    const { data: existing, error: fetchError } = await supabase
        .from('video_analysis')
        .select('*')
        .eq('video_id', videoId)
        .single();
    
    if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Supabase fetch error:', fetchError);
    }

    if (existing) {
        log('Cache HIT - Returning stored analysis');
        return NextResponse.json({
            success: true,
            source: 'cache',
            data: {
                videoId: existing.video_id,
                platform: existing.platform,
                visual_summary: existing.visual_summary,
                transcript: existing.transcript,
                audio_summary: existing.audio_summary,
                comprehensive_analysis: existing.comprehensive_analysis,
                hook_analysis: existing.hook_analysis,
                structure_analysis: existing.structure_analysis,
                style_analysis: existing.style_analysis
            }
        });
    }

    // 3. Perform Analysis (if cache miss)
    log('Cache MISS - Starting analysis');
    const analyzer = new VideoAnalyzer(log);
    
    const results = await analyzer.analyze(url); 

    // 4. Save to Supabase
    const { error: insertError } = await supabase
        .from('video_analysis')
        .upsert({
            video_id: videoId,
            platform: platform,
            video_url: url,
            visual_summary: results.visual_summary,
            transcript: results.transcript,
            audio_summary: results.audio_summary,
            comprehensive_analysis: results.comprehensive_analysis,
            hook_analysis: results.hook_analysis,
            structure_analysis: results.structure_analysis,
            style_analysis: results.style_analysis
        }, { onConflict: 'video_id' });

    if (insertError) {
        console.error('Supabase insert error:', insertError);
        // We continue anyway to return result to user
    } else {
        log('Analysis saved to database');
    }

    return NextResponse.json({
      success: true,
      source: 'fresh',
      data: {
        videoId: videoId,
        platform: platform,
        ...results
      }
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
