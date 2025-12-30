
import { NextResponse } from 'next/server';
import { ScriptPipeline } from '@/lib/script-pipeline';

export async function POST(req) {
    try {
        const body = await req.json();

        // This runs server-side, so keys are safe
        const result = await ScriptPipeline.generateScript(body);

        return NextResponse.json({ script: result });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Failed to generate script' }, { status: 500 });
    }
}
