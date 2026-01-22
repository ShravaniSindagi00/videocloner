import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET() {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { data, error } = await supabase
        .from('drafts_board')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching drafts:', error);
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
        // Extract fields. 'id' is generated. 'created_at' is default.
        const { status, content, platform, category, attachments, tags } = body;

        const { data, error } = await supabase
            .from('drafts_board')
            .insert([
                {
                    status,
                    content,
                    platform,
                    category,
                    attachments,
                    tags,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                },
            ])
            .select();

        if (error) {
            console.error('Error creating draft:', error);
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
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        // Allow ID to be passed in query param OR body
        const targetId = id || body.id;

        if (!targetId) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        const { status, content, platform, category, attachments, tags } = body;

        const { data, error } = await supabase
            .from('drafts_board')
            .update({
                status,
                content,
                platform,
                category,
                attachments,
                tags,
                updated_at: new Date().toISOString(),
            })
            .eq('id', targetId)
            .select();

        if (error) {
            console.error('Error updating draft:', error);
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
        .from('drafts_board')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting draft:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
