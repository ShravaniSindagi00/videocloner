import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const publicPages = ['/sign-in', '/register', '/forgot-password'];

  const publicApiRoutes = [
    '/api/auth/login',
    '/api/auth/signup',
    '/api/auth/logout',
    '/api/auth/me',
    '/api/auth/send-otp',
    '/api/auth/verify-otp',
    '/api/health',
    '/api/webhooks/stripe',
    '/api/auth/forgot-password',
    '/api/auth/reset-password'
  ];

  const isPublicPage = publicPages.includes(pathname) || pathname.startsWith('/reset-password');
  // const isPublicApi = publicApiRoutes.includes(pathname);
  const isPublicApi = publicApiRoutes.some(route =>
    pathname.startsWith(route)
  );

  const isStaticFile =
    pathname.startsWith('/_next') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|map)$/);

  if (isStaticFile) return NextResponse.next();

  if (isPublicApi || pathname.startsWith('/api/internal/logs/')) return NextResponse.next();

  const token = request.cookies.get('session')?.value;
  const payload = token ? await verifyToken(token) : null;
  const isAuthenticated = !!payload;
  const userId = payload?.sub || payload?.id || null;

  if (isPublicPage && isAuthenticated) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  const isApiRoute = pathname.startsWith('/api/');

  if (!isPublicPage && !isApiRoute && !isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  // if (isApiRoute && !isAuthenticated) 
  if (isApiRoute && !isAuthenticated && !isPublicApi) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requestHeaders = new Headers(request.headers);
  if (userId) {
    requestHeaders.set('x-user-id', String(userId));
  } else {
    requestHeaders.delete('x-user-id');
  }

  if (token) {
    requestHeaders.set('x-session-jwt', token);
  } else {
    requestHeaders.delete('x-session-jwt');
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
