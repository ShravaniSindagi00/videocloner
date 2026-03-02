import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';

export const runtime = "nodejs"; // REQUIRED for Stripe

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

const TIER_ALLOWANCES = {
    starter: 175,
    pro: 500,
    agency: 1500
};

export async function POST(req) {
    const body = Buffer.from(await req.arrayBuffer());
    const sig = req.headers.get("stripe-signature");

    let event;

    try {
        if (!sig) {
            return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
        }

        event = stripe.webhooks.constructEvent(
            body,
            sig,
            endpointSecret
        );
    } catch (err) {
        console.error("Webhook Error:", err.message);
        return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    try {
        console.log(`[Stripe Webhook] Received event: ${event.type}`);

        switch (event.type) {
            case "checkout.session.completed":
                await handleCheckoutSessionCompleted(event.data.object);
                break;

            case "invoice.paid":
                await handleInvoicePaid(event.data.object);
                break;

            case "customer.subscription.updated":
                await handleSubscriptionUpdated(event.data.object);
                break;

            case "customer.subscription.deleted":
                await handleSubscriptionDeleted(event.data.object);
                break;

            default:
                console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
        }

        return NextResponse.json({ received: true });

    } catch (err) {
        console.error("[Stripe Webhook] Handler Error:", err);
        return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
    }
}

// ─────────────────────────────────────────────────────────
// checkout.session.completed — First-time subscription
// ─────────────────────────────────────────────────────────
async function handleCheckoutSessionCompleted(session) {
    const userId = session.metadata?.userId;
    const planName = session.metadata?.planName?.toLowerCase();
    const stripeCustomerId = session.customer;
    const stripeSubscriptionId = session.subscription;

    if (!userId || !planName) {
        console.error("[Webhook] Missing metadata in checkout session");
        return;
    }

    const allowance = TIER_ALLOWANCES[planName] || 0;
    console.log(`[Webhook] Checkout completed: user=${userId}, plan=${planName}, credits=${allowance}, customer=${stripeCustomerId}, subscription=${stripeSubscriptionId}`);

    // 🔹 Cancel any existing subscription to prevent duplicates (since Checkout creates a new one)
    const { data: existingSub } = await supabase
        .from("subscriptions")
        .select("stripe_subscription_id")
        .eq("user_id", userId)
        .single();

    if (existingSub?.stripe_subscription_id && existingSub.stripe_subscription_id !== stripeSubscriptionId) {
        try {
            await stripe.subscriptions.cancel(existingSub.stripe_subscription_id);
            console.log(`[Webhook] Canceled old subscription ${existingSub.stripe_subscription_id} to prevent duplicates`);
        } catch (cancelErr) {
            console.warn(`[Webhook] Could not cancel old subscription (maybe already canceled): ${cancelErr.message}`);
        }
    }

    // 🔹 Upsert subscription WITH Stripe IDs
    const { error: subError } = await supabase
        .from("subscriptions")
        .upsert(
            {
                user_id: userId,
                tier: planName,
                status: "active",
                stripe_customer_id: stripeCustomerId,
                stripe_subscription_id: stripeSubscriptionId,
                updated_at: new Date().toISOString()
            },
            { onConflict: "user_id" }
        );

    if (subError) console.error("[Webhook] Subscription update error:", subError);

    // 🔹 Ensure user_tokens row exists (RPC does UPDATE, not INSERT — silently fails for new users)
    await supabase
        .from("user_tokens")
        .upsert(
            { user_id: userId, balance: 0, updated_at: new Date().toISOString() },
            { onConflict: 'user_id', ignoreDuplicates: true }
        );

    // 🔹 Add credits via atomic RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
        uid: userId,
        amount: allowance
    });

    if (rpcError) {
        console.warn('[Webhook] RPC failed, using fallback:', rpcError.message);
        const { data: tokenData } = await supabase
            .from("user_tokens")
            .select("balance")
            .eq("user_id", userId)
            .single();

        const newBalance = (tokenData?.balance || 0) + allowance;
        await supabase
            .from("user_tokens")
            .upsert({ user_id: userId, balance: newBalance, updated_at: new Date().toISOString() });
    }

    // 🔹 Log transaction
    await supabase.from("credit_transactions").insert({
        user_id: userId,
        action: "subscription_upgrade",
        amount: allowance,
        description: `Upgraded to ${planName} plan`,
        created_at: new Date().toISOString()
    });

    // 🔹 Send Subscription Success Email
    try {
        const { data: user } = await supabase
            .from('users')
            .select('first_name, fullname, username')
            .eq('id', userId)
            .single();

        if (user && user.username) {
            const { sendSubscriptionSuccessEmail } = await import('@/lib/email');
            sendSubscriptionSuccessEmail({
                userName: user.first_name || user.fullname || 'there',
                userEmail: user.username,
                planName: planName.charAt(0).toUpperCase() + planName.slice(1),
                credits: allowance
            }).catch(err => console.error('[Webhook] Subscription email failed:', err));
        }
    } catch (emailErr) {
        console.error('[Webhook] Failed to notify user of subscription:', emailErr);
    }

    // 🔹 Referral Conversion Tracking
    try {
        const { data: referral } = await supabase
            .from('referrals')
            .select('id, referrer_id, status')
            .eq('referred_id', userId)
            .single();

        if (referral && referral.status !== 'subscribed') {
            await supabase
                .from('referrals')
                .update({ status: 'subscribed' })
                .eq('id', referral.id);

            console.log(`[Webhook] 🎉 Referred user ${userId} converted to ${planName}! Referrer: ${referral.referrer_id}`);

            const { sendReferralSubscribedEmail } = await import('@/lib/email');
            const [referrerResult, referredResult] = await Promise.all([
                supabase.from('users').select('first_name, fullname, username').eq('id', referral.referrer_id).single(),
                supabase.from('users').select('first_name, fullname').eq('id', userId).single()
            ]);

            if (referrerResult.data?.username) {
                sendReferralSubscribedEmail({
                    referrerName: referrerResult.data?.first_name || referrerResult.data?.fullname || 'there',
                    referredName: referredResult.data?.first_name || referredResult.data?.fullname || 'Someone',
                    referrerEmail: referrerResult.data.username
                }).catch(err => console.error('[Webhook] Referral email failed:', err));
            }
        }
    } catch (refErr) {
        console.error('[Webhook] Referral tracking error:', refErr);
    }
}

// ─────────────────────────────────────────────────────────
// invoice.paid — Monthly recurring credit refill
// ─────────────────────────────────────────────────────────
async function handleInvoicePaid(invoice) {
    const subscriptionId = invoice.subscription;
    const billingReason = invoice.billing_reason;

    console.log(`[Webhook] Invoice paid: subscription=${subscriptionId}, reason=${billingReason}`);

    // Skip the first invoice — already handled by checkout.session.completed
    if (billingReason === 'subscription_create') {
        console.log('[Webhook] Skipping first invoice (handled by checkout.session.completed)');
        return;
    }

    // Only process recurring payments
    if (billingReason !== 'subscription_cycle') {
        console.log(`[Webhook] Skipping invoice with reason: ${billingReason}`);
        return;
    }

    // Look up which user owns this subscription
    const { data: subData, error: subError } = await supabase
        .from("subscriptions")
        .select("user_id, tier")
        .eq("stripe_subscription_id", subscriptionId)
        .single();

    if (subError || !subData) {
        console.error(`[Webhook] Could not find subscription for stripe_subscription_id=${subscriptionId}`, subError);
        return;
    }

    const { user_id: userId, tier } = subData;
    const allowance = TIER_ALLOWANCES[tier] || 0;

    if (allowance === 0) {
        console.warn(`[Webhook] Unknown tier "${tier}" for user ${userId}, skipping credit refill`);
        return;
    }

    console.log(`[Webhook] 🔄 Monthly refill: user=${userId}, tier=${tier}, credits=+${allowance}`);

    // Ensure user_tokens row exists (RPC does UPDATE, not INSERT)
    await supabase
        .from("user_tokens")
        .upsert(
            { user_id: userId, balance: 0, updated_at: new Date().toISOString() },
            { onConflict: 'user_id', ignoreDuplicates: true }
        );

    // Add monthly credits via atomic RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
        uid: userId,
        amount: allowance
    });

    if (rpcError) {
        console.warn('[Webhook] RPC failed for monthly refill, using fallback:', rpcError.message);
        const { data: tokenData } = await supabase
            .from("user_tokens")
            .select("balance")
            .eq("user_id", userId)
            .single();

        const newBalance = (tokenData?.balance || 0) + allowance;
        await supabase
            .from("user_tokens")
            .upsert({ user_id: userId, balance: newBalance, updated_at: new Date().toISOString() });
    }

    // Log transaction
    await supabase.from("credit_transactions").insert({
        user_id: userId,
        action: "monthly_refill",
        amount: allowance,
        description: `Monthly ${tier} plan credit refill (+${allowance})`,
        created_at: new Date().toISOString()
    });

    // Update subscription timestamp
    await supabase
        .from("subscriptions")
        .update({ updated_at: new Date().toISOString() })
        .eq("user_id", userId);

    console.log(`[Webhook] ✅ Monthly refill complete for user ${userId}: +${allowance} credits`);
}

// ─────────────────────────────────────────────────────────
// customer.subscription.updated — Plan changes via Portal
// ─────────────────────────────────────────────────────────
async function handleSubscriptionUpdated(subscription) {
    const subscriptionId = subscription.id;
    const customerId = subscription.customer;
    const status = subscription.status;

    console.log("[Webhook] subscription.updated details →", {
        id: subscriptionId,
        status: subscription.status,
        cancel_at_period_end: subscription.cancel_at_period_end,
        cancel_at: subscription.cancel_at,
        canceled_at: subscription.canceled_at,
        current_period_end: subscription.current_period_end,
    });

    console.log(`[Webhook] Subscription updated: id=${subscriptionId}, status=${status}`);

    // Find the user by stripe_subscription_id or stripe_customer_id
    const { data: subData, error: subLookupError } = await supabase
        .from("subscriptions")
        .select("user_id, tier, status")
        .or(`stripe_subscription_id.eq.${subscriptionId},stripe_customer_id.eq.${customerId}`)
        .single();

    if (subLookupError) {
        console.error(`[Webhook] subData lookup error:`, subLookupError);
    }

    if (!subData) {
        console.error(`[Webhook] Could not find subscription for id=${subscriptionId} or customer=${customerId}`);
        return;
    }

    console.log(`[Webhook] Found DB record: user_id=${subData.user_id}, tier=${subData.tier}, status=${subData.status}`);

    // Determine the new plan from the subscription items
    const priceAmount = subscription.items?.data?.[0]?.price?.unit_amount;
    let newTier = subData.tier; // default to current

    if (priceAmount === 2900) newTier = 'starter';
    else if (priceAmount === 7900) newTier = 'pro';
    else if (priceAmount === 19900) newTier = 'agency';

    let newStatus = status;
    if (status === 'active' || status === 'trialing') {
        if (subscription.cancel_at_period_end || subscription.cancel_at) {
            // cancel_at_period_end = portal "cancel at end of period"
            // cancel_at = portal "cancel at a scheduled date" (specific timestamp)
            newStatus = 'canceling';
        } else if (subData.status === 'canceling') {
            // Guard: don't downgrade 'canceling' → 'active' on duplicate events
            console.log('[Webhook] Ignoring duplicate updated event — keeping canceling status');
            return;
        } else {
            newStatus = 'active';
        }
    } else if (status === 'canceled' || status === 'unpaid' || status === 'incomplete_expired') {
        newStatus = 'canceled';
    } else if (status === 'past_due') {
        newStatus = 'past_due';
    }

    // Build update payload with cancellation timestamps
    const updatePayload = {
        tier: newTier,
        status: newStatus,
        stripe_subscription_id: subscriptionId,
        updated_at: new Date().toISOString()
    };

    // Use cancel_at OR current_period_end as the subscription end date
    const endTimestamp = subscription.cancel_at || subscription.current_period_end;
    if (endTimestamp) {
        updatePayload.current_period_end = new Date(endTimestamp * 1000).toISOString();
    }

    if (subscription.canceled_at) {
        updatePayload.canceled_at = new Date(subscription.canceled_at * 1000).toISOString();
    }

    // Update subscription in DB
    // Note: using stripe_subscription_id (text) instead of user_id (bigint) to avoid JS↔Postgres type mismatch
    const { data: updatedRow, error, count } = await supabase
        .from("subscriptions")
        .update(updatePayload)
        .eq("stripe_subscription_id", subscriptionId)
        .select()

    console.log(`[Webhook] Update result → rows affected: ${count}, error: ${JSON.stringify(error)}`);
    console.log(`[Webhook] Updated row from DB:`, JSON.stringify(updatedRow));

    if (error) {
        console.error("[Webhook] Error updating subscription:", error);
    } else {
        console.log(`[Webhook] Updated user ${subData.user_id} subscription: ${subData.tier} → ${newTier}, status: ${subData.status} → ${newStatus}`);

        // If it just changed to canceling, send an email
        if (newStatus === 'canceling') {
            const { sendSubscriptionCanceledEmail } = await import('@/lib/email');
            const { data: userRecord } = await supabase.from('users').select('first_name, fullname, username').eq('id', subData.user_id).single();
            if (userRecord?.username) {
                const endDate = endTimestamp
                    ? new Date(endTimestamp * 1000).toLocaleDateString()
                    : 'your billing period end';
                sendSubscriptionCanceledEmail({
                    userName: userRecord.first_name || userRecord.fullname || 'there',
                    userEmail: userRecord.username,
                    planName: newTier,
                    endDate
                }).catch(console.error);
            }
        }
    }
}

// ─────────────────────────────────────────────────────────
// customer.subscription.deleted — Cancellation
// ─────────────────────────────────────────────────────────
async function handleSubscriptionDeleted(subscription) {
    const subscriptionId = subscription.id;
    const customerId = subscription.customer;

    console.log(`[Webhook] Subscription deleted: id=${subscriptionId}`);

    // Try to find by stripe_subscription_id first, fallback to stripe_customer_id
    let result = await supabase
        .from("subscriptions")
        .update({
            status: "canceled",
            updated_at: new Date().toISOString()
        })
        .eq("stripe_subscription_id", subscriptionId);

    if (result.error) {
        // Fallback: try by customer ID
        result = await supabase
            .from("subscriptions")
            .update({
                status: "canceled",
                updated_at: new Date().toISOString()
            })
            .eq("stripe_customer_id", customerId);
    }

    if (result.error) {
        console.error("[Webhook] Error updating canceled subscription:", result.error);
    } else {
        console.log(`[Webhook] Marked subscription as canceled for subscription=${subscriptionId}`);

        // Send cancellation email
        const { data: subData } = await supabase
            .from("subscriptions")
            .select("user_id, tier")
            .or(`stripe_subscription_id.eq.${subscriptionId},stripe_customer_id.eq.${customerId}`)
            .single();

        if (subData) {
            try {
                const { sendSubscriptionCanceledEmail } = await import('@/lib/email');
                const { data: userRecord } = await supabase
                    .from('users')
                    .select('first_name, fullname, username')
                    .eq('id', subData.user_id)
                    .single();

                if (userRecord && userRecord.username) {
                    const endDate = subscription.canceled_at
                        ? new Date(subscription.canceled_at * 1000).toLocaleDateString()
                        : new Date().toLocaleDateString();

                    sendSubscriptionCanceledEmail({
                        userName: userRecord.first_name || userRecord.fullname || 'there',
                        userEmail: userRecord.username,
                        planName: subData.tier,
                        endDate: endDate
                    }).catch(err => console.error('[Webhook] Cancellation email failed:', err));
                }
            } catch (emailErr) {
                console.error('[Webhook] Failed to notify user of cancellation:', emailErr);
            }
        }
    }
}