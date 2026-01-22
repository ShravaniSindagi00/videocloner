import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import { Analytics } from '@/lib/analytics';

/**
 * Refresh outlier classifications for all videos
 * Can be triggered manually (Update Stats button) or via cron
 */
export async function POST(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        // Parse body if present, otherwise default to empty object
        let body = {};
        try {
            body = await request.json();
        } catch (e) {
            // No body sent, use empty object
        }
        const { userId, creatorIds, viralThreshold = 1.5, viralMinViews = 2000 } = body; // Include threshold params

        // Fetch videos to analyze
        let videosQuery = supabase.from('videos').select('*');
        
        if (creatorIds && creatorIds.length > 0) {
            videosQuery = videosQuery.in('creator_id', creatorIds);
        }

        const { data: videos, error: videosError } = await videosQuery;

        if (videosError) {
            console.error('Error fetching videos:', videosError);
            return NextResponse.json({ error: videosError.message }, { status: 500 });
        }

        // Fetch creators for subscriber counts
        let creatorsQuery = supabase.from('creators').select('id, subscriber_count');
        
        if (creatorIds && creatorIds.length > 0) {
            creatorsQuery = creatorsQuery.in('id', creatorIds);
        }

        const { data: creators, error: creatorsError } = await creatorsQuery;

        if (creatorsError) {
            console.error('Error fetching creators:', creatorsError);
            return NextResponse.json({ error: creatorsError.message }, { status: 500 });
        }

        // Map videos to format expected by Analytics.analyze
        const mappedVideos = videos.map(v => ({
            id: v.id,
            title: v.title,
            views: v.views || 0,
            likes: v.likes || 0,
            comments: v.comments || 0,
            creatorId: v.creator_id,
            channelTitle: v.title,
            publishedAt: v.published_at
        }));

        const mappedCreators = creators.map(c => ({
            id: c.id,
            subscriberCount: c.subscriber_count || 0
        }));

        // Run analysis with user-configured thresholds
        const analyzed = Analytics.analyze(mappedVideos, viralThreshold, viralMinViews, mappedCreators);

        // Update database in batches to avoid overwhelming Supabase connection pool
        console.log(`Updating ${analyzed.length} videos in database...`);
        
        const BATCH_SIZE = 50; // Process 50 videos at a time
        const batches = [];
        for (let i = 0; i < analyzed.length; i += BATCH_SIZE) {
            batches.push(analyzed.slice(i, i + BATCH_SIZE));
        }

        let successCount = 0;
        let failedCount = 0;
        const failedVideos = [];

        // Process batches sequentially to avoid connection pool exhaustion
        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];
            console.log(`Processing batch ${i + 1}/${batches.length} (${batch.length} videos)...`);

            const batchPromises = batch.map(async (video) => {
                try {
                    const { error } = await supabase
                        .from('videos')
                        .update({
                            analysis_data: {
                                stats: video.stats,
                                metrics: video.metrics,
                                outlier: video.outlier,
                                outlierDetails: video.outlierDetails
                            },
                            updated_at: new Date().toISOString()
                        })
                        .eq('id', video.id);

                    if (error) {
                        console.error(`Failed to update video ${video.id}:`, error.message);
                        return { id: video.id, success: false, error: error.message };
                    }

                    return { id: video.id, success: true };
                } catch (err) {
                    console.error(`Failed to update video ${video.id}:`, err);
                    return { id: video.id, success: false, error: err.message };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            const batchSuccesses = batchResults.filter(r => r.success).length;
            const batchFailures = batchResults.filter(r => !r.success).length;
            
            successCount += batchSuccesses;
            failedCount += batchFailures;
            failedVideos.push(...batchResults.filter(r => !r.success).map(r => r.id));

            console.log(`Batch ${i + 1} complete: ${batchSuccesses} succeeded, ${batchFailures} failed`);
        }

        console.log(`Update complete: ${successCount} succeeded, ${failedCount} failed`);

        return NextResponse.json({
            success: true,
            analyzed: analyzed.length,
            updated: successCount,
            failed: failedCount,
            breakdown: {
                viral: analyzed.filter(v => v.outlier === 'viral').length,
                boosted: analyzed.filter(v => v.outlier === 'boosted').length,
                engagement_bait: analyzed.filter(v => v.outlier === 'engagement_bait').length,
                normal: analyzed.filter(v => v.outlier === 'normal').length,
                none: analyzed.filter(v => v.outlier === null).length
            }
        });
    } catch (err) {
        console.error('Error refreshing outliers:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

/**
 * Get refresh status or trigger scheduled refresh
 */
export async function GET(request) {
    // This can be called by a cron job for bi-weekly auto-refresh
    const { searchParams } = new URL(request.url);
    const cronSecret = searchParams.get('secret');

    // Verify cron secret if provided
    if (cronSecret && cronSecret !== process.env.CRON_SECRET) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // For now, just return status
    // In production, you'd trigger the refresh here
    return NextResponse.json({
        message: 'Outlier refresh endpoint',
        method: 'POST to trigger manual refresh',
        cron: 'Use GET with ?secret=XXX for scheduled refresh'
    });
}
