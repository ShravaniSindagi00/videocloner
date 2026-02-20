import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';

export const runtime = "nodejs"; // REQUIRED for Stripe

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;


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
        switch (event.type) {
            case "checkout.session.completed":
                await handleCheckoutSessionCompleted(event.data.object);
                break;

            case "customer.subscription.deleted":
                await handleSubscriptionDeleted(event.data.object);
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        return NextResponse.json({ received: true });

    } catch (err) {
        console.error("Handler Error:", err);
        return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
    }
}

async function handleCheckoutSessionCompleted(session) {
    const userId = session.metadata?.userId;
    const planName = session.metadata?.planName?.toLowerCase();

    if (!userId || !planName) {
        console.error("Missing metadata in session");
        return;
    }

    const tierAllowances = {
        starter: 175,
        pro: 500,
        agency: 1500
    };

    const allowance = tierAllowances[planName] || 0;

    console.log(`Upgrading user ${userId} to ${planName} with ${allowance} credits`);

    // 🔹 Upsert subscription
    const { error: subError } = await supabase
        .from("subscriptions")
        .upsert(
            {
                user_id: userId,
                tier: planName,
                status: "active",
                updated_at: new Date().toISOString()
            },
            { onConflict: "user_id" }
        );

    if (subError) console.error("Subscription update error:", subError);

    // 🔹 Update user_tokens balance atomically
    const { data: tokenData } = await supabase
        .from("user_tokens")
        .select("balance")
        .eq("user_id", userId)
        .single();

    const newBalance = (tokenData?.balance || 0) + allowance;

    const { error: tokenError } = await supabase
        .from("user_tokens")
        .upsert({
            user_id: userId,
            balance: newBalance,
            updated_at: new Date().toISOString()
        });

    if (tokenError) console.error("User tokens update error:", tokenError);

    // 🔹 Update legacy credits table (if exists)
    const { data: legacyData } = await supabase
        .from("credits")
        .select("balance")
        .eq("user_id", userId)
        .single();

    if (legacyData) {
        await supabase
            .from("credits")
            .update({
                balance: (legacyData.balance || 0) + allowance,
                monthly_allowance: allowance,
                last_refill_at: new Date().toISOString()
            })
            .eq("user_id", userId);
    }

    // 🔹 Log transaction
    await supabase.from("credit_transactions").insert({
        user_id: userId,
        amount: allowance,
        action: "subscription_upgrade",
        description: `Upgraded to ${planName} plan`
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
            }).catch(err => console.error('[Email] Subscription success email failed:', err));
        }
    } catch (emailErr) {
        console.error('[Email] Failed to notify user of subscription success:', emailErr);
    }

    // 🔹 Referral Conversion Tracking
    // Check if this user was referred — if so, update referral status and notify referrer
    try {
        const { data: referral } = await supabase
            .from('referrals')
            .select('id, referrer_id, status')
            .eq('referred_id', userId)
            .single();

        if (referral && referral.status !== 'subscribed') {
            // Update referral status to "subscribed"
            await supabase
                .from('referrals')
                .update({ status: 'subscribed' })
                .eq('id', referral.id);

            console.log(`[Referral] 🎉 Referred user ${userId} converted to ${planName}! Referrer: ${referral.referrer_id}`);

            // Notify the referrer via email (async)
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
                }).catch(err => console.error('[Referral] Subscription email failed:', err));
            }
        }
    } catch (refErr) {
        // Don't fail the webhook if referral tracking errors
        console.error('[Referral] Conversion tracking error:', refErr);
    }
}

async function handleSubscriptionDeleted(subscription) {
    console.log("Subscription deleted:", subscription.id);

    // Example:
    // If you store stripe_subscription_id in subscriptions table:
    const { error } = await supabase
        .from("subscriptions")
        .update({
            status: "canceled",
            updated_at: new Date().toISOString()
        })
        .eq("stripe_subscription_id", subscription.id);

    if (error) {
        console.error("Error updating canceled subscription:", error);
    }
}