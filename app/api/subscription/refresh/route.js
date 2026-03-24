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
 * 
 * This is critical because each Stripe Checkout can create a new customer ID,
 * so a user may have subscriptions spread across multiple customer objects.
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

        // Check and refill credits if the subscription period has rolled over
        await checkAndRefillCredits(userId).catch(err => console.error('[Refresh API] Credit refill error:', err));

        // Get current subscription and user email from DB
        const { data: subData, error: subError } = await supabase
            .from('subscriptions')
            .select('stripe_subscription_id, stripe_customer_id, tier, status')
            .eq('user_id', userId)
            .single();

        if (subError || !subData?.stripe_customer_id) {
            return NextResponse.json({ status: 'free', tier: 'free' });
        }

        // Get user email to search for ALL Stripe customers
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
                userEmail = userData.username; // If not encrypted, use as-is
            }
        }

        // ─── COLLECT ALL SUBSCRIPTIONS ACROSS ALL CUSTOMER IDs ───
        let allSubscriptions = [];

        // Method 1: List subscriptions for the stored customer ID
        try {
            const subs = await stripe.subscriptions.list({
                customer: subData.stripe_customer_id,
                limit: 20,
                expand: ['data.items.data.price'],
            });
            allSubscriptions.push(...subs.data);
            console.log(`[Sub Refresh] Customer ${subData.stripe_customer_id}: ${subs.data.length} subscription(s)`);
        } catch (err) {
            console.warn(`[Sub Refresh] Could not list subs for stored customer: ${err.message}`);
        }

        // Method 2: Search for other Stripe customers by email (catches orphaned customers)
        if (userEmail) {
            try {
                const customers = await stripe.customers.list({
                    email: userEmail,
                    limit: 10,
                });

                for (const customer of customers.data) {
                    // Skip the one we already checked
                    if (customer.id === subData.stripe_customer_id) continue;

                    const subs = await stripe.subscriptions.list({
                        customer: customer.id,
                        limit: 10,
                        expand: ['data.items.data.price'],
                    });
                    allSubscriptions.push(...subs.data);
                    console.log(`[Sub Refresh] Other customer ${customer.id}: ${subs.data.length} subscription(s)`);
                }
            } catch (err) {
                console.warn(`[Sub Refresh] Could not search customers by email: ${err.message}`);
            }
        }

        // Deduplicate by subscription ID
        const seenIds = new Set();
        allSubscriptions = allSubscriptions.filter(sub => {
            if (seenIds.has(sub.id)) return false;
            seenIds.add(sub.id);
            return true;
        });

        console.log(`[Sub Refresh] User ${userId}: Found ${allSubscriptions.length} total subscription(s) across all customers`);

        // Log each subscription for debugging
        for (const sub of allSubscriptions) {
            console.log(`  → sub=${sub.id}, status=${sub.status}, cancel_at_period_end=${sub.cancel_at_period_end}, customer=${sub.customer}, price=${sub.items?.data?.[0]?.price?.unit_amount}`);
        }

        // ─── FIND THE "PRIMARY" SUBSCRIPTION ───
        // Priority: active (not canceling) > active (canceling) > past_due > trialing > canceled
        let primarySub = null;

        // 1. Active, non-canceling (neither cancel_at_period_end nor cancel_at scheduled)
        primarySub = allSubscriptions.find(s => s.status === 'active' && !s.cancel_at_period_end && !s.cancel_at);

        // 2. Active but canceling (cancel_at_period_end OR cancel_at scheduled)
        if (!primarySub) {
            primarySub = allSubscriptions.find(s => s.status === 'active' && (s.cancel_at_period_end || s.cancel_at));
        }

        // 3. Past due or trialing
        if (!primarySub) {
            primarySub = allSubscriptions.find(s => s.status === 'past_due' || s.status === 'trialing');
        }

        // 4. Most recently canceled
        if (!primarySub && allSubscriptions.length > 0) {
            primarySub = allSubscriptions
                .filter(s => s.status === 'canceled')
                .sort((a, b) => (b.canceled_at || 0) - (a.canceled_at || 0))[0];
        }

        // 5. Nothing found at all
        if (!primarySub) {
            console.log(`[Sub Refresh] No subscriptions found for user ${userId}, marking as canceled`);
            await supabase
                .from('subscriptions')
                .update({ status: 'canceled', updated_at: new Date().toISOString() })
                .eq('user_id', userId);
            return NextResponse.json({ status: 'canceled', tier: subData.tier, updated: true });
        }

        // ─── MAP STRIPE STATUS TO OUR STATUS ───
        const currentDbStatus = subData.status;
        let newStatus;

        if (primarySub.status === 'active' || primarySub.status === 'trialing') {
            // Check both cancel_at_period_end AND cancel_at (Stripe Portal uses cancel_at)
            newStatus = (primarySub.cancel_at_period_end || primarySub.cancel_at) ? 'canceling' : 'active';
        } else if (primarySub.status === 'canceled' || primarySub.status === 'unpaid' || primarySub.status === 'incomplete_expired') {
            newStatus = 'canceled';
        } else if (primarySub.status === 'past_due') {
            newStatus = 'past_due';
        } else {
            newStatus = primarySub.status;
        }

        // Detect tier from price
        const priceAmount = primarySub.items?.data?.[0]?.price?.unit_amount;
        let stripeTier = subData.tier;
        if (priceAmount === 2900) stripeTier = 'starter';
        else if (priceAmount === 7900) stripeTier = 'pro';
        else if (priceAmount === 19900) stripeTier = 'agency';

        const currentPeriodEnd = primarySub.current_period_end;

        console.log(`[Sub Refresh] Primary sub: ${primarySub.id} (customer=${primarySub.customer}), status=${newStatus}, tier=${stripeTier}, DB was: status=${currentDbStatus}, sub_id=${subData.stripe_subscription_id}`);

        // ─── CANCEL ALL OTHER ACTIVE SUBSCRIPTIONS ───
        // Clean up duplicates: if we found the primary, cancel any other active ones
        for (const sub of allSubscriptions) {
            if (sub.id !== primarySub.id && (sub.status === 'active' || sub.status === 'trialing')) {
                try {
                    await stripe.subscriptions.cancel(sub.id);
                    console.log(`[Sub Refresh] 🧹 Cleaned up duplicate active sub: ${sub.id}`);
                } catch (cancelErr) {
                    console.warn(`[Sub Refresh] Could not cancel duplicate sub ${sub.id}: ${cancelErr.message}`);
                }
            }
        }

        // ─── UPDATE DB ───
        const needsUpdate = (
            newStatus !== currentDbStatus ||
            stripeTier !== subData.tier ||
            primarySub.id !== subData.stripe_subscription_id ||
            primarySub.customer !== subData.stripe_customer_id
        );

        if (needsUpdate) {
            console.log(`[Sub Refresh] Updating user ${userId}: status ${currentDbStatus} → ${newStatus}, tier ${subData.tier} → ${stripeTier}, sub_id → ${primarySub.id}, customer → ${primarySub.customer}`);

            const updatePayload = {
                status: newStatus,
                tier: stripeTier,
                stripe_subscription_id: primarySub.id,
                stripe_customer_id: primarySub.customer,
                updated_at: new Date().toISOString()
            };

            if (primarySub.canceled_at) {
                updatePayload.canceled_at = new Date(primarySub.canceled_at * 1000).toISOString();
            }

            // Use cancel_at OR current_period_end as the subscription end date
            const cancelAt = primarySub.cancel_at || null;
            const itemPeriodEnd = primarySub.items?.data?.[0]?.current_period_end || null;
            const rootPeriodEnd = currentPeriodEnd || null;

            const endTimestamp =
                cancelAt ||
                itemPeriodEnd ||
                rootPeriodEnd ||
                null;

            if (endTimestamp) {
                updatePayload.current_period_end = new Date(endTimestamp * 1000).toISOString();
            }

            await supabase
                .from('subscriptions')
                .update(updatePayload)
                .eq('user_id', userId);

            // Send cancellation email if transitioning to canceling
            if (currentDbStatus === 'active' && newStatus === 'canceling') {
                const { sendSubscriptionCanceledEmail } = await import('@/lib/email');
                const { data: userRecord } = await supabase.from('users').select('first_name, fullname, username').eq('id', userId).single();
                if (userRecord?.username && endTimestamp) {
                    sendSubscriptionCanceledEmail({
                        userName: userRecord.first_name || userRecord.fullname || 'there',
                        userEmail: userRecord.username,
                        planName: stripeTier,
                        endDate: new Date(endTimestamp * 1000).toLocaleDateString()
                    }).catch(console.error);
                }
            }

            return NextResponse.json({ status: newStatus, tier: stripeTier, updated: true, current_period_end: endTimestamp });
        }

        return NextResponse.json({ status: newStatus, tier: stripeTier, updated: false, current_period_end: null });
    } catch (err) {
        console.error('[Sub Refresh] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}