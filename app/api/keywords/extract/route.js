import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req) {
    try {
        const { scriptText } = await req.json();

        if (!scriptText || scriptText.length < 50) {
            return NextResponse.json({
                error: 'Script text must be at least 50 characters'
            }, { status: 400 });
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `Analyze this video script and extract 3-5 main topics/keywords that would be good for YouTube SEO.

Focus on:
- Main subjects discussed
- Searchable phrases people would use
- Specific tools, techniques, or concepts mentioned

Script:
"""
${scriptText.slice(0, 3000)}
"""

Return ONLY a JSON array of 3-5 keyword phrases (2-4 words each), nothing else.
Example: ["ai video editing", "productivity tips", "content creation"]`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Parse JSON from response
        const jsonMatch = text.match(/\[[\s\S]*?\]/);
        if (!jsonMatch) {
            return NextResponse.json({ topics: [] });
        }

        const topics = JSON.parse(jsonMatch[0]);

        return NextResponse.json({
            topics: topics.slice(0, 5),
            source: 'ai_extraction'
        });

    } catch (error) {
        console.error('Topic extraction error:', error);
        return NextResponse.json(
            { error: 'Failed to extract topics', details: error.message },
            { status: 500 }
        );
    }
}
