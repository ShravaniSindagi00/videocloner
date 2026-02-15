import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ScriptPipeline } from '@/lib/script-pipeline';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_API_KEY
);

/**
 * GET /api/scripts/[id]
 * Fetches a specific script
 */
export async function GET(req, { params }) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;
        const { id } = await params;

        const { data, error } = await supabase
            .from('scripts')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json(
                    { error: 'Script not found' },
                    { status: 404 }
                );
            }
            throw error;
        }

        return NextResponse.json({
            success: true,
            script: data
        });

    } catch (error) {
        console.error('GET Script Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch script', details: error.message },
            { status: 500 }
        );
    }
}

/**
 * PATCH /api/scripts/[id]
 * Updates a specific script
 */
export async function PATCH(req, { params }) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;
        const { id } = await params;
        const body = await req.json();

        const { data, error } = await supabase
            .from('scripts')
            .update({
                ...body,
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

    } catch (error) {
        console.error('PATCH Script Error:', error);
        return NextResponse.json(
            { error: 'Failed to update script', details: error.message },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/scripts/[id]
 * Deletes a specific script
 */
export async function DELETE(req, { params }) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;
        const { id } = await params;

        const { error } = await supabase
            .from('scripts')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);

        if (error) throw error;

        return NextResponse.json({
            success: true,
            message: 'Script deleted'
        });

    } catch (error) {
        console.error('DELETE Script Error:', error);
        return NextResponse.json(
            { error: 'Failed to delete script', details: error.message },
            { status: 500 }
        );
    }
}

/**
 * POST /api/scripts/[id]/generate
 * Generates the final script from research and hook
 */
export async function POST(req, { params }) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;
        const { id } = await params;
        const { style, length, format, language } = await req.json();

        // Fetch the script with research and hook
        const { data: script, error: fetchError } = await supabase
            .from('scripts')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (fetchError) throw fetchError;

        if (!script.research_data || !script.selected_hook) {
            return NextResponse.json(
                { error: 'Script must have research and selected hook' },
                { status: 400 }
            );
        }

        // Generate the script
        const generatedScript = await ScriptPipeline.generateScriptFromResearch({
            topic: script.topic,
            research: script.research_data,
            hook: script.selected_hook,
            style: style || 'Conversational',
            length: length || 'Medium',
            format: format || 'Story',
            language: language || script.metadata?.language || 'English'
        });

        // Update the script in database
        const { data: updatedScript, error: updateError } = await supabase
            .from('scripts')
            .update({
                script_content: generatedScript,
                status: 'completed',
                metadata: {
                    ...script.metadata,
                    style,
                    length,
                    format,
                    generated_at: new Date().toISOString()
                },
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('user_id', userId)
            .select()
            .single();

        if (updateError) throw updateError;

        return NextResponse.json({
            success: true,
            script: updatedScript
        });

    } catch (error) {
        console.error('Generate Script Error:', error);
        return NextResponse.json(
            { error: 'Failed to generate script', details: error.message },
            { status: 500 }
        );
    }
}
