import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { getAllReferrals, getAdminReferralStats, updateReferral } from '@/lib/referral';

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

/**
 * Verify admin access
 */
async function verifyAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;

    if (!token) return null;

    const payload = await verifyToken(token);
    const userId = payload?.sub || payload?.id;

    if (!userId || String(userId) !== String(ADMIN_USER_ID)) return null;

    return userId;
}

/**
 * GET /api/admin/referrals
 * Returns all referrals + admin stats
 */
export async function GET() {
    const adminId = await verifyAdmin();
    if (!adminId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const [referrals, stats] = await Promise.all([
            getAllReferrals(),
            getAdminReferralStats()
        ]);

        return NextResponse.json({
            referrals: referrals.map(r => ({
                id: r.id,
                referrer: {
                    id: r.referrer?.id,
                    name: r.referrer?.first_name || r.referrer?.fullname || 'Unknown'
                },
                referred: {
                    id: r.referred?.id,
                    name: r.referred?.first_name || r.referred?.fullname || 'Unknown',
                    joinedAt: r.referred?.created_at
                },
                code: r.referral_code,
                status: r.status,
                rewardGiven: r.reward_given,
                notes: r.notes,
                createdAt: r.created_at
            })),
            stats
        });
    } catch (error) {
        console.error('Admin referral API error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

/**
 * PATCH /api/admin/referrals
 * Update a referral (notes, status, etc.)
 */
export async function PATCH(req) {
    const adminId = await verifyAdmin();
    if (!adminId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const { referralId, updates } = await req.json();

        if (!referralId) {
            return NextResponse.json({ error: 'referralId required' }, { status: 400 });
        }

        // Only allow specific fields to be updated
        const allowed = {};
        if (updates.status) allowed.status = updates.status;
        if (updates.notes !== undefined) allowed.notes = updates.notes;

        const result = await updateReferral(referralId, allowed);

        return NextResponse.json(result);
    } catch (error) {
        console.error('Admin referral update error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
