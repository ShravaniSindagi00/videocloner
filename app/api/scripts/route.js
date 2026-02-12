import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_API_KEY
);

/**
 * GET /api/scripts
 * Lists all scripts for the current user
 */
export async function GET(req) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;

        const { data, error } = await supabase
            .from('scripts')
            .select('*')
            .eq('user_id', userId)
            .eq('status', 'completed')
            .order('updated_at', { ascending: false });

        if (error) {
            throw error;
        }

        return NextResponse.json({
            success: true,
            scripts: data || []
        });

    } catch (error) {
        console.error('GET Scripts Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch scripts', details: error.message },
            { status: 500 }
        );
    }
}

/**
 * POST /api/scripts
 * Creates or updates a script
 */
export async function POST(req) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;
        const body = await req.json();
        const {
            id,
            title,
            topic,
            status,
            type,
            research_data,
            selected_hook,
            hooks_generated,
            script_content,
            metadata
        } = body;

        // If ID provided, update existing script
        if (id) {
            const { data, error } = await supabase
                .from('scripts')
                .update({
                    title,
                    topic,
                    status,
                    type,
                    script_text: script_content || '', // Legacy column
                    script_json: {}, // Legacy column
                    research_data,
                    selected_hook,
                    hooks_generated,
                    script_content,
                    metadata,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id)
                .eq('user_id', userId)
                .select()
                .single();

            if (error) throw error;

            return NextResponse.json({
                success: true,
                script: data
            });
        }

        // Otherwise, create new script
        const { data, error } = await supabase
            .from('scripts')
            .insert({
                user_id: userId,
                title: title || topic || 'Untitled Script',
                topic,
                status: status || 'draft',
                type: type || 'original',
                script_text: script_content || '', // Legacy column - provide default
                script_json: {}, // Legacy column
                research_data,
                selected_hook,
                hooks_generated,
                script_content,
                metadata
            })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({
            success: true,
            script: data
        }, { status: 201 });

    } catch (error) {
        console.error('POST Scripts Error:', error);
        return NextResponse.json(
            { error: 'Failed to save script', details: error.message },
            { status: 500 }
        );
    }
}
