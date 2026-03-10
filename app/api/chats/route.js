import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import useAuth from '@/hooks/useAuth'; // Note: Cannot use hooks in API routes directly, will use session/headers or supabase.auth

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const videoUrl = searchParams.get('videoUrl');
    const type = searchParams.get('type');

    if (!userId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    let query = supabase
        .from('chats')
        .select('*')
        .eq('user_id', userId)
        .eq('is_deleted', false);

    if (videoUrl) {
        query = query.eq('video_url', videoUrl);
    }

    if (type) {
        query = query.eq('type', type);
    }

    const { data: chats, error } = await query.order('updated_at', { ascending: false });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ chats });
}

export async function POST(req) {
    try {
        const { userId, type, videoUrl, title } = await req.json();

        if (!userId) {
            return NextResponse.json({ error: 'userId is required' }, { status: 400 });
        }

        const { data: newChat, error } = await supabase
            .from('chats')
            .insert({
                user_id: userId,
                type: type || 'general',
                video_url: videoUrl || null,
                title: title || 'New Chat',
                is_deleted: false
            })
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ chat: newChat });
    } catch (err) {
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
}
