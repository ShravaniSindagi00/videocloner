import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { decrypt } from '@/lib/crypto';
import { checkAndRefillCredits } from '@/lib/credits';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2023-10-16',
});

/**
 * POST /api/subscription/refresh
 * Checks ALL Stripe subscriptions across ALL customer IDs for this user.
 * Handles: cancellations, duplicate customers, plan changes, expirations.
 */
export async function POST() {
    try {
        // Authenticate user
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = String(payload.sub || payload.id);

        // Get current subscription and user email from DB
        const { data: subData, error: subError } = await supabase
            .from('subscriptions')
            .select('stripe_subscription_id, stripe_customer_id, tier, status')
            .eq('user_id', userId)
            .single();

        if (subError || !subData?.stripe_customer_id) {
            return NextResponse.json({ status: 'free', tier: 'free' });
        }

        // Get user email
        const { data: userData } = await supabase
            .from('users')
            .select('username')
            .eq('id', userId)
            .single();

        let userEmail = null;
        if (userData?.username) {
            try {
                userEmail = decrypt(userData.username);
            } catch {
                userEmail = userData.username;
            }
        }

        // ─── COLLECT ALL SUBSCRIPTIONS ───
        let allSubscriptions = [];
        try {
            const subs = await stripe.subscriptions.list({
                customer: subData.stripe_customer_id,
                limit: 20,
                expand: ['data.items.data.price'],
            });
            allSubscriptions.push(...subs.data);
        } catch (err) {
            console.warn(`[Sub Refresh] ${err.message}`);
        }

        if (userEmail) {
            try {
                const customers = await stripe.customers.list({ email: userEmail, limit: 10 });
                for (const customer of customers.data) {
                    if (customer.id === subData.stripe_customer_id) continue;
                    const subs = await stripe.subscriptions.list({
                        customer: customer.id,
                        limit: 10,
                        expand: ['data.items.data.price'],
                    });
                    allSubscriptions.push(...subs.data);
                }
            } catch (err) {
                console.warn(`[Sub Refresh] ${err.message}`);
            }
        }

        // Deduplicate
        const seenIds = new Set();
        allSubscriptions = allSubscriptions.filter(sub => {
            if (seenIds.has(sub.id)) return false;
            seenIds.add(sub.id);
            return true;
        });

        // ─── FIND PRIMARY SUBSCRIPTION ───
        let primarySub = allSubscriptions.find(s => s.status === 'active' && !s.cancel_at_period_end && !s.cancel_at);
        if (!primarySub) primarySub = allSubscriptions.find(s => s.status === 'active' && (s.cancel_at_period_end || s.cancel_at));
        if (!primarySub) primarySub = allSubscriptions.find(s => s.status === 'past_due' || s.status === 'trialing');
        if (!primarySub && allSubscriptions.length > 0) {
            primarySub = allSubscriptions
                .filter(s => s.status === 'canceled')
                .sort((a, b) => (b.canceled_at || 0) - (a.canceled_at || 0))[0];
        }

        if (!primarySub) {
            await supabase.from('subscriptions').update({ status: 'canceled', updated_at: new Date().toISOString() }).eq('user_id', userId);
            return NextResponse.json({ status: 'canceled', tier: subData.tier, updated: true });
        }

        // ─── MAP STATUS & TIER ───
        const currentDbStatus = subData.status;
        let newStatus;
        if (primarySub.status === 'active' || primarySub.status === 'trialing') {
            newStatus = (primarySub.cancel_at_period_end || primarySub.cancel_at) ? 'canceling' : 'active';
        } else if (['canceled', 'unpaid', 'incomplete_expired'].includes(primarySub.status)) {
            newStatus = 'canceled';
        } else {
            newStatus = primarySub.status;
        }

        const priceAmount = primarySub.items?.data?.[0]?.price?.unit_amount;
        let stripeTier = subData.tier;
        if (priceAmount === 2900) stripeTier = 'starter';
        else if (priceAmount === 7900) stripeTier = 'pro';
        else if (priceAmount === 19900) stripeTier = 'agency';

        const needsUpdate = (
            newStatus !== currentDbStatus ||
            stripeTier !== subData.tier ||
            primarySub.id !== subData.stripe_subscription_id ||
            primarySub.customer !== subData.stripe_customer_id
        );

        if (needsUpdate) {
            const updatePayload = {
                status: newStatus,
                tier: stripeTier,
                stripe_subscription_id: primarySub.id,
                stripe_customer_id: primarySub.customer,
                updated_at: new Date().toISOString()
            };
            const endTimestamp = primarySub.cancel_at || primarySub.items?.data?.[0]?.current_period_end || primarySub.current_period_end;
            if (endTimestamp) updatePayload.current_period_end = new Date(endTimestamp * 1000).toISOString();
            if (primarySub.canceled_at) updatePayload.canceled_at = new Date(primarySub.canceled_at * 1000).toISOString();

            await supabase.from('subscriptions').update(updatePayload).eq('user_id', userId);

            // Handle email if canceling
            if (currentDbStatus === 'active' && newStatus === 'canceling') {
                const { sendSubscriptionCanceledEmail } = await import('@/lib/email');
                const { data: userRecord } = await supabase.from('users').select('first_name').eq('id', userId).single();
                if (userRecord && endTimestamp) {
                    sendSubscriptionCanceledEmail({
                        userName: userRecord.first_name || 'there',
                        userEmail: decrypt(userData.username),
                        planName: stripeTier,
                        endDate: new Date(endTimestamp * 1000).toLocaleDateString()
                    }).catch(console.error);
                }
            }
        }

<<<<<<< Updated upstream
        // Final credit refill check now that the DB status is fully synced from Stripe
        await checkAndRefillCredits(userId).catch(err => console.error('[Refresh API] Post-sync refill error:', err));

        return NextResponse.json({ status: newStatus, tier: stripeTier, updated: needsUpdate });
=======
        // 🔥 Added Monthly Credit Refill Check (Lazy)
        // Ensure user gets credits immediately after sync
        await checkAndRefillCredits(userId).catch(err => console.error('[Sub Refresh] Refill error:', err));

        return NextResponse.json({ status: newStatus, tier: stripeTier, updated: false, current_period_end: null });
>>>>>>> Stashed changes
    } catch (err) {
        console.error('[Sub Refresh] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}