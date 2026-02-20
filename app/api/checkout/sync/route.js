import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const TIER_ALLOWANCES = {
    starter: 175,
    pro: 500,
    agency: 1500
};

/**
 * POST /api/checkout/sync
 * Syncs a completed checkout session with the database.
 * Handles first-time purchases AND plan upgrades/downgrades.
 * Idempotent: won't double-credit if webhook already handled the same session.
 * 
 * Body: { sessionId: string }
 */
export async function POST(req) {
    try {
        // Authenticate user
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = String(payload.sub || payload.id);
        const { sessionId } = await req.json();

        if (!sessionId) {
            return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
        }

        // Retrieve the checkout session from Stripe
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (!session || session.payment_status !== 'paid') {
            return NextResponse.json({ error: 'Session not paid or not found' }, { status: 400 });
        }

        // Verify the session belongs to this user
        const sessionUserId = session.metadata?.userId;
        if (String(sessionUserId) !== userId) {
            console.warn(`[Checkout Sync] User ${userId} tried to sync session for user ${sessionUserId}`);
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const planName = session.metadata?.planName?.toLowerCase();
        const stripeCustomerId = session.customer;
        const stripeSubscriptionId = session.subscription;

        if (!planName || !stripeCustomerId) {
            return NextResponse.json({ error: 'Missing plan or customer data in session' }, { status: 400 });
        }

        // Check current subscription state
        const { data: existingSub } = await supabase
            .from('subscriptions')
            .select('stripe_customer_id, stripe_subscription_id, tier, status')
            .eq('user_id', userId)
            .single();

        // Determine if this is a new purchase, upgrade, or already synced
        const isNewPurchase = !existingSub?.stripe_customer_id;
        const isPlanChange = existingSub?.tier && existingSub.tier !== planName;
        const isAlreadySynced = existingSub?.stripe_subscription_id === stripeSubscriptionId && existingSub?.tier === planName;

        if (isAlreadySynced) {
            console.log(`[Checkout Sync] Session already synced for user ${userId} (${planName}), skipping`);
            return NextResponse.json({ success: true, alreadySynced: true });
        }

        const allowance = TIER_ALLOWANCES[planName] || 0;

        // If they already have an active subscription that is DIFFERENT from this new one, we need to cancel the old one 
        // to prevent duplicate billing (because we create prices on-the-fly and Checkout doesn't upgrade natively)
        if (existingSub?.stripe_subscription_id && existingSub.stripe_subscription_id !== stripeSubscriptionId) {
            try {
                await stripe.subscriptions.cancel(existingSub.stripe_subscription_id);
                console.log(`[Checkout Sync] Canceled old subscription ${existingSub.stripe_subscription_id} to prevent duplicates`);
            } catch (cancelErr) {
                console.warn(`[Checkout Sync] Could not cancel old subscription (maybe already canceled): ${cancelErr.message}`);
            }
        }

        if (isPlanChange) {
            console.log(`[Checkout Sync] Plan change: user=${userId}, ${existingSub.tier} → ${planName}, customer=${stripeCustomerId}`);
        } else {
            console.log(`[Checkout Sync] New purchase: user=${userId}, plan=${planName}, customer=${stripeCustomerId}, subscription=${stripeSubscriptionId}`);
        }

        // Determine the correct status to save
        // If this is the SAME subscription as before, we don't want to accidentally overwrite
        // a 'canceling' status back to 'active' just because sync was called again.
        let newStatus = 'active';
        if (existingSub?.stripe_subscription_id === stripeSubscriptionId && existingSub?.status === 'canceling') {
            newStatus = 'canceling';
        }

        // Upsert subscription with Stripe IDs and updated tier
        const { error: subError } = await supabase
            .from('subscriptions')
            .upsert(
                {
                    user_id: userId,
                    tier: planName,
                    status: newStatus,
                    stripe_customer_id: stripeCustomerId,
                    stripe_subscription_id: stripeSubscriptionId,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'user_id' }
            );

        if (subError) {
            console.error('[Checkout Sync] Subscription upsert error:', subError);
            return NextResponse.json({ error: 'Failed to update subscription' }, { status: 500 });
        }

        // Add credits — ensure user_tokens row exists first, then increment atomically
        // The RPC does UPDATE (not INSERT), so it silently does nothing for new users without a row
        await supabase
            .from('user_tokens')
            .upsert(
                { user_id: userId, balance: 0, updated_at: new Date().toISOString() },
                { onConflict: 'user_id', ignoreDuplicates: true }
            );

        const { error: rpcError } = await supabase.rpc('increment_balance', {
            uid: userId,
            amount: allowance
        });

        if (rpcError) {
            console.warn('[Checkout Sync] RPC failed, using direct upsert:', rpcError.message);
            const { data: tokenData } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', userId)
                .single();

            const newBalance = (tokenData?.balance || 0) + allowance;
            await supabase
                .from('user_tokens')
                .upsert({ user_id: userId, balance: newBalance, updated_at: new Date().toISOString() });
        }

        // Verify credits were actually added
        const { data: verifyData } = await supabase
            .from('user_tokens')
            .select('balance')
            .eq('user_id', userId)
            .single();
        console.log(`[Checkout Sync] Credits verification: user=${userId}, balance=${verifyData?.balance ?? 'NO ROW'}, expected +${allowance}`);

        // Log transaction
        const action = isPlanChange ? 'plan_upgrade' : 'subscription_upgrade';
        const description = isPlanChange
            ? `Upgraded from ${existingSub.tier} to ${planName} plan`
            : `Subscribed to ${planName} plan`;

        await supabase.from('token_transactions').insert({
            user_id: userId,
            action,
            amount: allowance,
            description: `${description} (+${allowance} credits)`,
            created_at: new Date().toISOString()
        });

        console.log(`[Checkout Sync] ✅ Synced user ${userId}: ${planName} plan, +${allowance} credits, customer=${stripeCustomerId}`);

        return NextResponse.json({ success: true, plan: planName, credits: allowance, upgraded: isPlanChange });
    } catch (err) {
        console.error('[Checkout Sync] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
