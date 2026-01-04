
import { NextResponse } from 'next/server';
import { BlueprintEngine } from '@/lib/blueprint-engine';

export async function POST(req) {
    try {
        const body = await req.json();
        const { videoIds, niche, context } = body;

        console.log('[Blueprint API] Received request with videoIds:', videoIds);

        if (!videoIds || !Array.isArray(videoIds) || videoIds.length === 0) {
            return NextResponse.json(
                { error: 'At least one video ID is required' },
                { status: 400 }
            );
        }

        console.log('[Blueprint API] Creating job for videoIds:', videoIds);

        const job = await BlueprintEngine.createJob({
            videos: videoIds, // Map API param 'videoIds' to Engine param 'videos'
            niche: niche || 'general',
            context: context || {}
        });

        console.log('[Blueprint API] Job created:', job);

        return NextResponse.json({
            success: true,
            job
        });

    } catch (error) {
        console.error('Blueprint Creation Error:', error);
        return NextResponse.json(
            { error: 'Failed to create blueprint job' },
            { status: 500 }
        );
    }
}
