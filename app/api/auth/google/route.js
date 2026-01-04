import { NextResponse } from 'next/server';

const SCOPES = [
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/yt-analytics.readonly',
    'https://www.googleapis.com/auth/youtube.force-ssl' // Needed for real channel management if expanded later
];

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

// Use environment variable or fall back to production URL
const getRedirectUri = (request) => {
    // Check for explicit env var first
    if (process.env.GOOGLE_REDIRECT_URI) {
        return process.env.GOOGLE_REDIRECT_URI;
    }
    // Otherwise, derive from request origin
    const origin = request.headers.get('origin') || request.headers.get('host');
    if (origin?.includes('localhost')) {
        return 'http://localhost:3000/api/auth/google/callback';
    }
    return 'https://videocloner.vercel.app/api/auth/google/callback';
};

export async function GET(request) {
    if (!CLIENT_ID || !CLIENT_SECRET) {
        return NextResponse.json({ error: 'Missing Google Auth Credentials' }, { status: 500 });
    }

    const REDIRECT_URI = getRedirectUri(request);

    // Generate OAuth URL
    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        scope: SCOPES.join(' '),
        access_type: 'offline', // Request refresh token
        prompt: 'consent' // Force consent to ensure we get a refresh token
    });

    const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

    return NextResponse.redirect(url);
}
