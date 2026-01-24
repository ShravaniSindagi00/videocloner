import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const limitParam = Number(searchParams.get('limit'));
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 20;

    const cursorPublishedAt = searchParams.get('cursorPublishedAt');
    const cursorVideoId = searchParams.get('cursorVideoId');



    const { data: mapping, error: mapErr } = await supabase
      .from('user_creators')
      .select('creator_id')
      .eq('user_id', Number(userId));

    if (mapErr) {
      return NextResponse.json({ error: mapErr.message }, { status: 500 });
    }

    const creatorIds = (mapping || []).map((m) => m.creator_id).filter(Boolean);

    if (!creatorIds.length) {
      return NextResponse.json({
        data: [],
        limit,
        cursor: null,
        nextCursor: null,
        hasMore: false
      });
    }

    let metricsQuery = supabase
      .from('video_metrics')
      .select('id, creator_id, platform, published_at, views, likes, comments')
      .in('creator_id', creatorIds)
      .order('published_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);

    if (cursorPublishedAt && cursorVideoId) {
      metricsQuery = metricsQuery.or(
        `published_at.lt.${cursorPublishedAt},and(published_at.eq.${cursorPublishedAt},id.lt.${cursorVideoId})`
      );
    }

    const { data: metricsRows, error: metricsErr } = await metricsQuery;

    if (metricsErr) {
      return NextResponse.json({ error: metricsErr.message }, { status: 500 });
    }

    const videoIds = (metricsRows || []).map((v) => v.id).filter(Boolean);

    if (!videoIds.length) {
      return NextResponse.json({
        data: [],
        limit,
        cursor: cursorPublishedAt ? { cursorPublishedAt, cursorVideoId } : null,
        nextCursor: null,
        hasMore: false
      });
    }

    const { data: contentRows, error: contentErr } = await supabase
      .from('video_content')
      .select('video_id, title, description, thumbnail_url, analysis_data')
      .in('video_id', videoIds);

    if (contentErr) {
      return NextResponse.json({ error: contentErr.message }, { status: 500 });
    }

    const contentMap = new Map();
    for (const row of contentRows || []) {
      contentMap.set(row.video_id, row);
    }

    const merged = (metricsRows || []).map((m) => {
      const content = contentMap.get(m.id);

      return {
        id: m.id,
        creator_id: m.creator_id,
        platform: m.platform,
        published_at: m.published_at,

        views: m.views || 0,
        likes: m.likes || 0,
        comments: m.comments || 0,

        title: content?.title || null,
        description: content?.description || null,
        thumbnail_url: content?.thumbnail_url || null,
        analysis_data: content?.analysis_data || {},
        has_content: !!content
      };
    });

    const last = merged[merged.length - 1];
    const nextCursor = last
      ? { cursorPublishedAt: last.published_at, cursorVideoId: last.id }
      : null;

    return NextResponse.json({
      data: merged,
      limit,
      cursor: cursorPublishedAt ? { cursorPublishedAt, cursorVideoId } : null,
      nextCursor,
      hasMore: merged.length === limit
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch videos' },
      { status: 500 }
    );
  }
}



export async function POST(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const {
            id,
            creator_id,
            title,
            description,
            platform,
            published_at,
            thumbnail_url,
            views,
            likes,
            comments,
            analysis_data
        } = body;

        // Validation based on schema: id and platform are not null (besides PK constraints)
        if (!id || !platform) {
            return NextResponse.json({ error: 'Video ID and Platform are required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('videos')
            .upsert([
                {
                    id,
                    creator_id,
                    title,
                    description,
                    platform,
                    published_at,
                    thumbnail_url,
                    views: views || 0,
                    likes: likes || 0,
                    comments: comments || 0,
                    analysis_data: analysis_data || {},
                    updated_at: new Date().toISOString(),
                },
            ])
            .select();

        if (error) {
            console.error('Error creating video:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json(data[0], { status: 201 });
    } catch (err) {
        console.error('Error processing request:', err);
        return NextResponse.json({ error: 'Invalid request' }, { status: 500 });
    }
}

export async function PUT(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        const body = await request.json();

        if (!id) {
            return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
        }

        const updates = {
            ...body,
            updated_at: new Date().toISOString(), // Manually update updated_at if trigger doesn't cover API updates or just to be safe. (Schema says trigger exists)
        };

        // Remove primary key from updates if present just in case
        delete updates.id;

        const { data, error } = await supabase
            .from('videos')
            .update(updates)
            .eq('id', id)
            .select();

        if (error) {
            console.error('Error updating video:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json(data[0]);
    } catch (err) {
        console.error('Error processing request:', err);
        return NextResponse.json({ error: 'Invalid request' }, { status: 500 });
    }
}

export async function DELETE(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    const { error } = await supabase
        .from('videos')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting video:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}

export async function PATCH(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const { videos } = body; // Array of { id, analysis_data }

        if (!videos || !Array.isArray(videos)) {
            return NextResponse.json({ error: 'Videos array is required' }, { status: 400 });
        }

        // Bulk update analysis_data for multiple videos
        const updates = await Promise.all(
            videos.map(async (video) => {
                if (!video.id || !video.analysis_data) {
                    console.error('Missing data for video:', video.id);
                    return { id: video.id, success: false, error: 'Missing id or analysis_data' };
                }

                const { data, error } = await supabase
                    .from('videos')
                    .update({
                        analysis_data: video.analysis_data,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', video.id)
                    .select();

                if (error) {
                    console.error(`Failed to update video ${video.id}:`, error.message);
                    return { id: video.id, success: false, error: error.message };
                }

                if (!data || data.length === 0) {
                    console.error(`Video ${video.id} not found in database`);
                    return { id: video.id, success: false, error: 'Video not found in database' };
                }

                return { id: video.id, success: true, data: data[0] };
            })
        );

        const successCount = updates.filter(u => u.success).length;
        const failedCount = updates.filter(u => !u.success).length;
        const failedVideos = updates.filter(u => !u.success);

        // Log summary
        console.log(`Bulk update complete: ${successCount} succeeded, ${failedCount} failed`);
        if (failedVideos.length > 0) {
            console.log('Failed video IDs:', failedVideos.map(f => f.id).join(', '));
            console.log('Sample errors:', failedVideos.slice(0, 5).map(f => ({ id: f.id, error: f.error })));
        }

        return NextResponse.json({
            success: true,
            total: videos.length,
            updated: successCount,
            failed: failedCount,
            failedVideos: failedVideos.slice(0, 10), // Return first 10 failed for debugging
            results: updates
        });
    } catch (err) {
        console.error('Error bulk updating videos:', err);
        return NextResponse.json({ error: 'Invalid request' }, { status: 500 });
    }
}

