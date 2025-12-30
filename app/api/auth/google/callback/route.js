import { NextResponse } from 'next/server';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

// Use environment variable or fall back to production URL
const getRedirectUri = (request) => {
    if (process.env.GOOGLE_REDIRECT_URI) {
        return process.env.GOOGLE_REDIRECT_URI;
    }
    const url = new URL(request.url);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
        return `http://localhost:${url.port || 3000}/api/auth/google/callback`;
    }
    return 'https://videocloner.vercel.app/api/auth/google/callback';
};

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
        return NextResponse.json({ error }, { status: 400 });
    }

    if (!code) {
        return NextResponse.json({ error: 'No code provided' }, { status: 400 });
    }

    const REDIRECT_URI = getRedirectUri(request);

    try {
        // Exchange code for tokens
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                code,
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                redirect_uri: REDIRECT_URI,
                grant_type: 'authorization_code',
            }),
        });

        const tokens = await tokenResponse.json();

        if (tokens.error) {
            throw new Error(tokens.error_description || tokens.error);
        }

        // Determine return URL (usually the audit page)
        const returnUrl = new URL('/', request.url);
        returnUrl.searchParams.set('view', 'audit');
        returnUrl.searchParams.set('auth_success', 'true');

        const response = NextResponse.redirect(returnUrl);

        // Set cookies for access token (HttpOnly, Secure in prod)
        // Note: In a real production app, use an encrypted session or database.
        // For this MVP, we store the access token in a cookie to make it accessible to client/server.
        response.cookies.set('yt_access_token', tokens.access_token, {
            httpOnly: true, // Not accessible via JS
            secure: process.env.NODE_ENV === 'production',
            maxAge: tokens.expires_in,
            path: '/',
        });

        // Also set a client-readable cookie just to know we are logged in
        response.cookies.set('yt_auth_status', 'connected', {
            httpOnly: false,
            maxAge: tokens.expires_in,
            path: '/',
        });


        if (tokens.refresh_token) {
            response.cookies.set('yt_refresh_token', tokens.refresh_token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                maxAge: 30 * 24 * 60 * 60, // 30 days
                path: '/',
            });
        }

        return response;

    } catch (err) {
        console.error('Token exchange failed', err);
        return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
    }
}
