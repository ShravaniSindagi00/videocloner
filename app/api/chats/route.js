import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';

export async function GET(req) {
    const auth = await requireAuth(req);
    if (auth.error) {
        return auth.error;
    }

    const { searchParams } = new URL(req.url);
    const userId = auth.userId;
    const videoUrl = searchParams.get('videoUrl');
    const type = searchParams.get('type');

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
        const auth = await requireAuth(req);
        if (auth.error) {
            return auth.error;
        }
        const { userId } = auth;
        const { type, videoUrl, title } = await req.json();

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
