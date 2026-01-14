import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    try {
        if (!slug) {
            // Fetch all prompts if no slug is provided
            const { data, error } = await supabase
                .from('prompts')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return NextResponse.json(data);
        }

        // Fetch single prompt by slug
        const { data, error } = await supabase
            .from('prompts')
            .select('*')
            .eq('slug', slug)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return NextResponse.json({ error: 'Prompt not found' }, { status: 404 });
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Error in GET /api/prompt:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
