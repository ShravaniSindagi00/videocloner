import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(req) {
    const body = await req.text();
    const sig = req.headers.get('stripe-signature');

    let event;

    try {
        if (endpointSecret && sig) {
            event = stripe.webhooks.constructEvent(body, sig, endpointSecret);
        } else {
            event = JSON.parse(body);
        }
    } catch (err) {
        console.error(`Webhook Error: ${err.message}`);
        return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object;
            await handleCheckoutSessionCompleted(session);
            break;
        case 'customer.subscription.deleted':
            const subscription = event.data.object;
            await handleSubscriptionDeleted(subscription);
            break;
        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
}

async function handleCheckoutSessionCompleted(session) {
    const userId = session.metadata.userId;
    const planName = session.metadata.planName.toLowerCase();

    if (!userId) {
        console.error('No userId in session metadata');
        return;
    }

    const tierAllowances = {
        starter: 175,
        pro: 500,
        agency: 1500
    };

    const allowance = tierAllowances[planName] || 0;

    console.log(`Upgrading user ${userId} to ${planName} with ${allowance} credits`);

    // Update subscription
    const { error: subError } = await supabase
        .from('subscriptions')
        .upsert({
            user_id: userId,
            tier: planName,
            status: 'active',
            updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

    if (subError) console.error('Error updating subscription:', subError);

    // Update user_tokens
    const { data: tokenData } = await supabase
        .from('user_tokens')
        .select('balance')
        .eq('user_id', userId)
        .single();

    const newTokenBalance = (tokenData?.balance || 0) + allowance;

    const { error: tokenError } = await supabase
        .from('user_tokens')
        .upsert({
            user_id: userId,
            balance: newTokenBalance,
            updated_at: new Date().toISOString()
        });

    if (tokenError) console.error('Error updating user_tokens:', tokenError);

    // Also update legacy credits table
    const { data: legacyData } = await supabase
        .from('credits')
        .select('balance')
        .eq('user_id', userId)
        .single();

    if (legacyData) {
        await supabase
            .from('credits')
            .update({
                balance: (legacyData.balance || 0) + allowance,
                monthly_allowance: allowance,
                last_refill_at: new Date().toISOString()
            })
            .eq('user_id', userId);
    }

    // Log transaction
    await supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: allowance,
        action: 'subscription_upgrade',
        description: `Upgraded to ${planName} plan`
    });
}

async function handleSubscriptionDeleted(subscription) {
    // Handle cancellation
    // Note: We need a mapping between stripe_id and user_id to handle this properly
    // For now, we only update by subscription ID if the column existed.
    console.log('Subscription deleted event received for:', subscription.id);

    if (error) console.error('Error handling subscription deletion:', error);
}
