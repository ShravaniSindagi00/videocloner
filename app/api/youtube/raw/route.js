import { NextResponse } from 'next/server';

/**
 * YouTube Raw Proxy Pipe
 * Forwards requests to Google API using server-side YOUTUBE_API_KEY
 * This allows the client-side hook to orchestrate complex logic without exposing the key.
 */
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint'); // e.g., 'search', 'videos'

    if (!endpoint) {
        return NextResponse.json({ error: 'Endpoint is required' }, { status: 400 });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'YouTube API key not configured' }, { status: 500 });
    }

    // Capture all other params to forward
    const forwardParams = new URLSearchParams();
    searchParams.forEach((value, key) => {
        if (key !== 'endpoint') {
            forwardParams.append(key, value);
        }
    });
    forwardParams.append('key', apiKey);

    const baseUrl = `https://www.googleapis.com/youtube/v3/${endpoint}`;
    const targetUrl = `${baseUrl}?${forwardParams.toString()}`;

    try {
        const res = await fetch(targetUrl);
        const data = await res.json();

        if (!res.ok) {
            console.error('[YouTube RAW Proxy Error]', data);
            return NextResponse.json(data, { status: res.status });
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('[RAW Proxy Fatal]', error);
        return NextResponse.json({ error: 'Failed to communicate with YouTube' }, { status: 500 });
    }
}
