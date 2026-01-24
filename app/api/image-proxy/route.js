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
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            timeout: 5000, // 5 second timeout
        });

        const contentType = response.headers['content-type'] || 'image/jpeg';

        const headers = new Headers();
        headers.set('Content-Type', contentType);
        headers.set('Cache-Control', 'public, max-age=3600');

        return new NextResponse(response.data, {
            status: 200,
            headers
        });
    } catch (error) {
        // Silently handle expected CDN errors (403/404 for expired URLs)
        // Only log unexpected errors (network issues, timeouts, etc.)
        const status = error.response?.status || error.status;
        const isExpectedError = status === 403 || status === 404;
        
        // Return 404 silently - client-side handler will show placeholder
        return new NextResponse(null, { status: 404 });
    }
}
