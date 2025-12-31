import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username');

    let query = supabase
        .from('user_styles')
        .select('*')
        .order('created_at', { ascending: false });

    if (username) {
        query = query.eq('username', username);
    }

    const { data, error } = await query;

    if (error) {
        console.error('Error fetching user styles:', error);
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
        const { name, prompt, username, system_instruction } = body;

        if (!name || !prompt || !username) {
            return NextResponse.json({ error: 'Name, prompt, and username are required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('user_styles')
            .insert([
                {
                    name,
                    prompt,
                    username,
                    system_instruction: system_instruction || '',
                    created_at: new Date().toISOString(),
                },
            ])
            .select();

        if (error) {
            console.error('Error creating user style:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json(data[0], { status: 201 });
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
        return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabase
        .from('user_styles')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting user style:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
