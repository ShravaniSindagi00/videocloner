import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');

    if (!url) {
        return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    try {
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            headers: {
                // Mimic a browser to avoid some bot detection, though generic might suffice
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                // Omit Referer to be safe, or set a generic one if needed
            }
        });

        const contentType = response.headers['content-type'] || 'image/jpeg';

        // Create headers for the response
        const headers = new Headers();
        headers.set('Content-Type', contentType);
        headers.set('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour

        return new NextResponse(response.data, {
            status: 200,
            headers
        });
    } catch (error) {
        console.error('Error proxying image:', error.message);
        // Return a 404 or generic error image if possible, but 404 for now
        return NextResponse.json({ error: 'Failed to fetch image' }, { status: 404 });
    }
}
