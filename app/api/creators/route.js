import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const id = searchParams.get('id');

    let query = supabase
        .from('creators')
        .select('*');

    if (id) {
        query = query.eq('id', id);
    } else if (userId) {
        query = query.contains('users', [userId]);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching creators:', error);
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
        const { creator_id, platform, name, subscriber_count, avatar_url, users } = body;

        if (!creator_id || !platform || !name) {
            return NextResponse.json({ error: 'Creator ID, Platform and Name are required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('creators')
            .insert([
                {
                    id: creator_id,
                    platform,
                    name,
                    subscriber_count: subscriber_count || 0,
                    avatar_url,
                    users: users || [],
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                },
            ])
            .select();

        if (error) {
            console.error('Error creating creator:', error);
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
        const body = await request.json();
        const { id, ...updates } = body;

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('creators')
            .update({
                ...updates,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .select();

        if (error) {
            console.error('Error updating creator:', error);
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
        return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabase
        .from('creators')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting creator:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
