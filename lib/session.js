import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  return payload || null;
}
