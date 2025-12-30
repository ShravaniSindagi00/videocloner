import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function middleware(request) {
    const { pathname } = request.nextUrl;

    // Define paths that are public and don't require authentication
    const publicPaths = ['/sign-in', '/register'];
    const isPublicPath = publicPaths.includes(pathname);

    // Get the token from the cookies
    const token = request.cookies.get('session')?.value;

    // Verify the token
    const payload = await verifyToken(token);
    const isAuthenticated = !!payload;

    // Redirect logic
    if (isPublicPath && isAuthenticated) {
        // If user is authenticated and tries to access public paths, redirect to home
        return NextResponse.redirect(new URL('/', request.url));
    }

    if (!isPublicPath && !isAuthenticated) {
        // If user is not authenticated and tries to access protected paths, redirect to sign-in
        return NextResponse.redirect(new URL('/sign-in', request.url));
    }

    // Allow the request to proceed
    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public folder content if any
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
