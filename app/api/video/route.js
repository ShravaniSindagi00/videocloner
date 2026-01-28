import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const creator_id = searchParams.get('creator_id');
    const id = searchParams.get('id');

    console.log("LOGS ----->", creator_id, id, userId)

    let query = supabase
        .from('videos')
        .select('*');

    if (id) {
        query = query.eq('id', id);
    } else if (creator_id) {
        query = query.eq('creator_id', creator_id);
    } else if (userId) {
        // Fetch creator IDs that the user follows
        const { data: userCreators, error: creatorError } = await supabase
            .from('creators')
            .select('id')
            .contains('users', [userId]);

        if (creatorError) {
            console.error('Error fetching user creators:', creatorError);
            return NextResponse.json({ error: creatorError.message }, { status: 500 });
        }

        if (userCreators && userCreators.length > 0) {
            const creatorIds = userCreators.map(c => c.id);
            query = query.in('creator_id', creatorIds);
        } else {
            // If user follows no creators, return empty array
            return NextResponse.json([]);
        }
    }

    // Default order
    query = query.order('published_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
        console.error('Error fetching videos:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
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

