import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { decrypt } from '@/lib/crypto';
import { getEnabledFeaturesForTier, normalizeTier } from '@/lib/features';
import { checkAndRefillCredits } from '@/lib/credits';

export async function GET() {
  try {
    if (!supabase) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;

    if (!token) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      cookieStore.delete('session');
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const userId = payload?.sub || payload?.id;

    if (!userId) {
      cookieStore.delete('session');
      return NextResponse.json({ user: null }, { status: 200 });
    }

<<<<<<< Updated upstream
    // Lazy refill credits if needed
    checkAndRefillCredits(userId).catch(err => console.error('[Me API] Refill error:', err));
=======
    // 🔥 Added Monthly Credit Refill Check (Lazy)
    // Run asynchronously to not block the main auth response
    checkAndRefillCredits(userId).catch(err => console.error('[Auth Me] Refill error:', err));
>>>>>>> Stashed changes

    const { data: user, error } = await supabase
      .from('users')
      .select('id, fullname, username, onboarding_completed, creator_type, primary_niche, first_name, last_name')
      .eq('id', userId)
      .single();

    if (error || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    user.username = decrypt(user.username);

    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('tier')
      .eq('user_id', userId)
      .maybeSingle();

    const tier = normalizeTier(subscription?.tier);

    const displayName =
      user.fullname ||
      (user.username?.includes('@') ? user.username.split('@')[0] : user.username) ||
      'Creator';

    return NextResponse.json(
      {
        user: {
          ...user,
          fullname: displayName,
          tier,
          features: getEnabledFeaturesForTier(tier),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
