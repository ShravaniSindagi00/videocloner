import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const { title, topic } = await request.json();

        if (!title) {
            return NextResponse.json({ error: 'Title is required' }, { status: 400 });
        }

        // Try to use Gemini API if available
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

        if (GEMINI_API_KEY) {
            try {
                const prompt = `Generate 3 alternative YouTube video titles for the following title. Make them more engaging, clickable, and SEO-optimized. Each title should be under 60 characters.

Current title: "${title}"

Return a JSON array with exactly 3 objects, each having "title" (string) and "score" (number 70-95) properties. Only return the JSON array, no other text.

Example format:
[
  {"title": "New Title Here", "score": 85},
  {"title": "Another Title", "score": 82},
  {"title": "Third Option", "score": 79}
]`;

                const res = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: {
                                temperature: 0.8,
                                maxOutputTokens: 500
                            }
                        })
                    }
                );

                if (res.ok) {
                    const data = await res.json();
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

                    // Extract JSON from response
                    const jsonMatch = text?.match(/\[[\s\S]*\]/);
                    if (jsonMatch) {
                        const suggestions = JSON.parse(jsonMatch[0]);
                        return NextResponse.json({ suggestions });
                    }
                }
            } catch (aiError) {
                console.error('AI title generation failed:', aiError);
                // Fall through to mock generation
            }
        }

        // Fallback: Generate mock suggestions
        const templates = [
            { prefix: "🔥 ", suffix: " - Complete Guide" },
            { prefix: "Why ", suffix: " Actually Matters" },
            { prefix: "The Secret to ", suffix: " Nobody Tells You" },
            { prefix: "", suffix: " (Step-by-Step Tutorial)" },
            { prefix: "How I ", suffix: " in 2025" },
            { prefix: "Master ", suffix: " Like a Pro" }
        ];

        const baseTitle = title.replace(/[^a-zA-Z0-9\s]/g, '').substring(0, 30);
        const shuffled = templates.sort(() => Math.random() - 0.5);

        const suggestions = shuffled.slice(0, 3).map((template, idx) => ({
            title: `${template.prefix}${baseTitle}${template.suffix}`,
            score: Math.floor(Math.random() * 15) + 75 - (idx * 3)
        }));

        return NextResponse.json({ suggestions });

    } catch (error) {
        console.error('Title generation error:', error);
        return NextResponse.json({ error: 'Failed to generate titles' }, { status: 500 });
    }
}
