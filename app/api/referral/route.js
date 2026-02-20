import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { getOrCreateReferralCode, getReferralStats } from '@/lib/referral';

/**
 * GET /api/referral
 * Returns the current user's referral code and stats
 */
export async function GET() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        const userId = payload?.sub || payload?.id;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get or create referral code
        const code = await getOrCreateReferralCode(userId);

        // Get stats
        const stats = await getReferralStats(userId);

        // Build share URL (only if code exists)
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.emulaince.com';
        const shareUrl = code ? `${baseUrl}/register?ref=${code}` : null;

        return NextResponse.json({
            code: code || null,
            shareUrl,
            error: !code ? 'Failed to generate referral code. Check server logs for details.' : undefined,
            stats: {
                totalReferrals: stats.totalReferrals,
                totalCreditsEarned: stats.totalCreditsEarned,
                referrals: stats.referrals.map(r => ({
                    name: r.referred?.first_name || r.referred?.fullname || 'Unknown',
                    date: r.created_at,
                    status: r.status
                }))
            }
        });
    } catch (error) {
        console.error('Referral API error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
