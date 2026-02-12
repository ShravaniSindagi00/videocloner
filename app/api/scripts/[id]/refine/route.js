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
 * POST /api/scripts/[id]/refine
 * Refines an existing script using AI based on user instructions.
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
        const { instruction } = await req.json();

        if (!instruction) {
            return NextResponse.json({ error: 'Instruction is required' }, { status: 400 });
        }

        // 1. Fetch the existing script
        const { data: script, error: fetchError } = await supabase
            .from('scripts')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (fetchError || !script) {
            return NextResponse.json({ error: 'Script not found' }, { status: 404 });
        }

        // 2. Call the refinement pipeline
        // Note: Using the method I previously added to ScriptPipeline
        const refinedScriptContent = await ScriptPipeline.asyncRefineScript({
            topic: script.topic,
            originalScript: script.script_content,
            instruction,
            language: script.metadata?.language || 'English'
        });

        // 3. Update the script in the database
        const { data: updatedScript, error: updateError } = await supabase
            .from('scripts')
            .update({
                script_content: refinedScriptContent,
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
        console.error('Refine Script Error:', error);
        return NextResponse.json(
            { error: 'Failed to refine script', details: error.message },
            { status: 500 }
        );
    }
}
