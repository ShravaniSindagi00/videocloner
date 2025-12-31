import { NextResponse } from "next/server";

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');

    if (!query) {
        return NextResponse.json({ error: 'Query parameter "q" is required' }, { status: 400 });
    }

    try {
        // YouTube autocomplete endpoint - free, no API key needed
        const url = `https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&q=${encodeURIComponent(query)}`;

        const res = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        if (!res.ok) {
            throw new Error(`YouTube API returned ${res.status}`);
        }

        const text = await res.text();

        // Parse JSONP response: window.google.ac.h(["query",[["suggestion1",0],["suggestion2",0],...]])
        const match = text.match(/\[.*\]/s);
        if (!match) {
            return NextResponse.json({ query, suggestions: [] });
        }

        const data = JSON.parse(match[0]);

        // Extract suggestion strings from nested array
        const suggestions = data[1]?.map(item => {
            // Each item is like ["suggestion text", 0] or ["suggestion text", 0, [512]]
            return typeof item === 'string' ? item : item[0];
        }).filter(Boolean) || [];

        return NextResponse.json({
            query,
            suggestions: suggestions.slice(0, 15),
            source: 'youtube_autocomplete'
        });

    } catch (error) {
        console.error('Keyword suggestion error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch keyword suggestions', details: error.message },
            { status: 500 }
        );
    }
}
