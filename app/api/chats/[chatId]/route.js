import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(req, { params }) {
    const { chatId } = await params;

    if (!chatId) {
        return NextResponse.json({ error: 'chatId is required' }, { status: 400 });
    }

    // 1. Fetch chat metadata
    const { data: chat, error: chatError } = await supabase
        .from('chats')
        .select('*')
        .eq('id', chatId)
        .single();

    if (chatError || !chat) {
        return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }

    // 2. Fetch messages
    const { data: messages, error: messagesError } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

    if (messagesError) {
        return NextResponse.json({ error: messagesError.message }, { status: 500 });
    }

    return NextResponse.json({ chat, messages });
}

export async function DELETE(req, { params }) {
    const { chatId } = await params;

    if (!chatId) {
        return NextResponse.json({ error: 'chatId is required' }, { status: 400 });
    }

    // Soft delete
    const { error } = await supabase
        .from('chats')
        .update({ is_deleted: true })
        .eq('id', chatId);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
