import { ScriptPipeline } from "@/lib/script-pipeline";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const body = await req.json();
        const { topic, type, length, tone, context } = body;

        if (!topic) {
            return NextResponse.json(
                { error: "Topic is required" },
                { status: 400 }
            );
        }

        const script = await ScriptPipeline.generateScript({
            topic,
            type: type || 'Script',
            length: length || 'Medium',
            tone: tone || 'Conversational',
            context
        });

        console.log("Successfully generated AI script");
        return NextResponse.json({ success: true, data: script });
    } catch (error) {
        console.error("API Script Route ERROR:", error);
        return NextResponse.json(
            { error: "Failed to generate script", details: error.message },
            { status: 500 }
        );
    }
}
