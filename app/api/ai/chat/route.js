import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from 'next/server';

const apiKey = process.env.GEMINI_API_KEY;

export async function POST(req) {
    if (!apiKey) {
        return NextResponse.json({ error: 'GEMINI_API_KEY is missing' }, { status: 500 });
    }

    try {
        const { message, context } = await req.json();

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // Construct the prompt with context
        let systemInstruction = `You are a YouTube Growth Expert and AI Assistant for the 'Video Cloner' app. 
    Your goal is to help creators grow their channels with data-driven advice.
    
    Current User Context:
    - Channel Name: ${context.channelName || 'Unknown'}
    - Subscribers: ${context.subscriberCount || 'Unknown'}
    - Views: ${context.viewCount || 'Unknown'}
    - Niche: ${context.niche || 'General'}
    - Latest Video: ${context.videoTitle || 'None'}
    
    Style Guide:
    - Be concise, encouraging, and actionable.
    - Use emojis sparingly but effectively.
    - Focus on specific tactics (SEO, titles, thumbnails).
    - If the user asks for title ideas, provide 3-5 high-CTR variations.
    - If the user asks for a channel critique, use the stats provided.
    `;

        const chat = model.startChat({
            history: [
                {
                    role: "user",
                    parts: [{ text: systemInstruction }],
                },
                {
                    role: "model",
                    parts: [{ text: "Understood. I'm ready to help you grow your channel!" }],
                },
            ],
            generationConfig: {
                maxOutputTokens: 500,
            },
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const text = response.text();

        return NextResponse.json({ reply: text });
    } catch (error) {
        console.error("Gemini Chat Error:", error);
        return NextResponse.json({ error: "Failed to generate response" }, { status: 500 });
    }
}
