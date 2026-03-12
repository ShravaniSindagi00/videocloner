import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CHAT_PAGE_SIZE } from '@/lib/chat/checkpoints';
import { requireAuth } from '@/lib/server-auth';

export async function GET(req, { params }) {
    const auth = await requireAuth(req);
    if (auth.error) {
        return auth.error;
    }

    const { chatId } = await params;

    if (!chatId) {
        return NextResponse.json({ error: 'chatId is required' }, { status: 400 });
    }

    // 1. Fetch chat metadata
    const { data: chat, error: chatError } = await supabase
        .from('chats')
        .select('*')
        .eq('id', chatId)
        .eq('user_id', auth.userId)
        .single();

    if (chatError || !chat) {
        return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit')) || CHAT_PAGE_SIZE, 100);
    const beforeCreatedAt = searchParams.get('beforeCreatedAt');
    const beforeId = searchParams.get('beforeId');

    // 2. Fetch paginated messages
    let messagesQuery = supabase
        .from('chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);

    if (beforeCreatedAt && beforeId) {
        messagesQuery = messagesQuery.or(
            `created_at.lt.${beforeCreatedAt},and(created_at.eq.${beforeCreatedAt},id.lt.${beforeId})`
        );
    } else if (beforeCreatedAt) {
        messagesQuery = messagesQuery.lt('created_at', beforeCreatedAt);
    }

    const { data: rawMessages, error: messagesError } = await messagesQuery;

    if (messagesError) {
        return NextResponse.json({ error: messagesError.message }, { status: 500 });
    }

    const hasMore = (rawMessages || []).length > limit;
    const page = hasMore ? rawMessages.slice(0, limit) : (rawMessages || []);
    const orderedMessages = [...page].reverse();
    const oldestMessage = orderedMessages[0];
    const { data: chargeRows, error: chargesError } = await supabase
        .from('chat_credit_reservations')
        .select('request_id, actual_cost, status, metadata, created_at, updated_at')
        .or(`chat_id.eq.${chatId},metadata->>chatId.eq.${chatId}`)
        .eq('status', 'settled')
        .gt('actual_cost', 0)
        .order('updated_at', { ascending: true });

    if (chargesError) {
        return NextResponse.json({ error: chargesError.message }, { status: 500 });
    }

    return NextResponse.json({
        chat,
        messages: orderedMessages,
        charges: chargeRows || [],
        hasMore,
        nextCursor: hasMore && oldestMessage
            ? {
                beforeCreatedAt: oldestMessage.created_at,
                beforeId: oldestMessage.id,
            }
            : null,
    });
}

export async function DELETE(req, { params }) {
    const auth = await requireAuth(req);
    if (auth.error) {
        return auth.error;
    }

    const { chatId } = await params;

    if (!chatId) {
        return NextResponse.json({ error: 'chatId is required' }, { status: 400 });
    }

    // Soft delete
    const { error } = await supabase
        .from('chats')
        .update({ is_deleted: true })
        .eq('id', chatId)
        .eq('user_id', auth.userId);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}

export async function PATCH(req, { params }) {
    const auth = await requireAuth(req);
    if (auth.error) {
        return auth.error;
    }

    const { chatId } = await params;

    if (!chatId) {
        return NextResponse.json({ error: 'chatId is required' }, { status: 400 });
    }

    let body;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const allowedFields = ['title', 'video_url', 'is_deleted'];
    const updates = Object.fromEntries(
        Object.entries(body || {}).filter(([key]) => allowedFields.includes(key))
    );

    if (Object.keys(updates).length === 0) {
        return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    const { data, error } = await supabase
        .from('chats')
        .update(updates)
        .eq('id', chatId)
        .eq('user_id', auth.userId)
        .select('*')
        .single();

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ chat: data });
}
