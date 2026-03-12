import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

function getUserIdFromPayload(payload) {
  if (!payload) return null;
  return payload.sub || payload.id || null;
}

export async function getAuthContext(request) {
  const headerUserId = request?.headers?.get('x-user-id');
  const headerToken = request?.headers?.get('x-session-jwt');

  if (headerUserId) {
    return {
      userId: headerUserId,
      payload: headerToken ? await verifyToken(headerToken) : null,
      source: 'middleware',
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  const payload = token ? await verifyToken(token) : null;
  const userId = getUserIdFromPayload(payload);

  return {
    userId,
    payload,
    source: 'cookie',
  };
}

export async function requireAuth(request) {
  const auth = await getAuthContext(request);

  if (!auth.userId) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  return auth;
}
