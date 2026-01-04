import { getGeminiModel } from "@/lib/gemini";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { messages } = await req.json();

        if (!messages || !Array.isArray(messages)) {
            return NextResponse.json(
                { error: "Messages array is required" },
                { status: 400 }
            );
        }

        // Convert messages to Gemini format
        // Gemini expects history to NOT include the last message which is sent in sendMessage
        // And roles should be 'user' or 'model'
        const history = messages.slice(0, -1)
            .filter(m => m.content && String(m.content).trim() !== '')
            .map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: String(m.content) }]
            }));

        const lastMessage = messages[messages.length - 1];

        // Ensure we have a valid prompt
        if (!lastMessage || !lastMessage.content) {
            return NextResponse.json(
                { error: "Last message content is required" },
                { status: 400 }
            );
        }

        const model = getGeminiModel("gemini-flash-latest");

        const chat = model.startChat({
            history: history,
        });

        const result = await chat.sendMessageStream(lastMessage.content);

        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                try {
                    for await (const chunk of result.stream) {
                        const text = chunk.text();
                        if (text) {
                            controller.enqueue(encoder.encode(text));
                        }
                    }
                    controller.close();
                } catch (error) {
                    controller.error(error);
                }
            },
        });

        return new Response(stream, {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });

    } catch (error) {
        console.error("Chat API Detailed Error:", error);
        // Ensure error response is JSON
        return NextResponse.json(
            { error: error.message || "Internal Server Error" },
            { status: 500 }
        );
    }
}
