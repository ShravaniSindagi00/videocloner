import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function POST(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const { user_id, topic, script_text, script_json, metadata } = body;

        // Validation
        if (!user_id || !topic || !script_text || !script_json) {
            return NextResponse.json({ 
                error: 'user_id, topic, script_text, and script_json are required' 
            }, { status: 400 });
        }

        // Check if script already exists for this user and topic (for update)
        const { data: existingScript } = await supabase
            .from('scripts')
            .select('id')
            .eq('user_id', user_id)
            .eq('topic', topic)
            .order('created_at', { ascending: false })
            .limit(1);

        let result;

        if (existingScript && existingScript.length > 0) {
            // Update existing script
            const { data, error } = await supabase
                .from('scripts')
                .update({
                    script_text,
                    script_json,
                    metadata,
                    updated_at: new Date().toISOString()
                })
                .eq('id', existingScript[0].id)
                .select();

            if (error) {
                console.error('Error updating script:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }

            result = { data: data[0], updated: true };
        } else {
            // Insert new script
            const { data, error } = await supabase
                .from('scripts')
                .insert([{
                    user_id,
                    topic,
                    script_text,
                    script_json,
                    metadata,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }])
                .select();

            if (error) {
                console.error('Error saving script:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }

            result = { data: data[0], updated: false };
        }

        return NextResponse.json(result, { status: 200 });
    } catch (err) {
        console.error('Error processing request:', err);
        return NextResponse.json({ error: 'Invalid request' }, { status: 500 });
    }
}
