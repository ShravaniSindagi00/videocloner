
import { NextResponse } from 'next/server';
import { ScriptGenerator } from '@/lib/script-generator';
import { BlueprintEngine } from '@/lib/blueprint-engine';

export async function POST(req) {
    try {
        const body = await req.json();
        const { blueprintId, blueprint, topic, niche, audience } = body;

        let targetBlueprint = blueprint;

        // If ID provided, fetch it (in prod DB)
        // For v1 in-memory, we might need to rely on client passing the full object 
        // OR BlueprintEngine exposing a lookup if it persists jobs long enough.
        // For robustness in v1, let's prefer the passed full blueprint object.

        if (!targetBlueprint && blueprintId) {
            // Try to find job result
            // const job = BlueprintEngine.getJob(blueprintId); // logic mismatch, job ID vs result ID
            // Skipping for now, rely on client passing blueprint
        }

        if (!targetBlueprint || !topic) {
            return NextResponse.json({ error: 'Blueprint and Topic required' }, { status: 400 });
        }

        const script = await ScriptGenerator.generateFromBlueprint(targetBlueprint, {
            topic,
            niche: niche || 'General',
            audience: audience || 'General Audience'
        });

        return NextResponse.json({
            success: true,
            script
        });

    } catch (error) {
        console.error('Script API Error:', error);
        return NextResponse.json(
            { error: 'Failed to generate script' },
            { status: 500 }
        );
    }
}
