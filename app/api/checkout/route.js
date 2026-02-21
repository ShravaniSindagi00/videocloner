import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(req) {
    try {
        // Authenticate user
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const authUserId = String(payload.sub || payload.id);
        const { planName, userId } = await req.json();

        // Verify the userId matches the authenticated user
        if (String(userId) !== authUserId) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        // Map plan names to their respective amounts (in cents)
        const planDetails = {
            'Starter': { amount: 2900, credits: 175 },
            'Pro': { amount: 7900, credits: 500 },
            'Agency': { amount: 19900, credits: 1500 },
        };

        const plan = planDetails[planName];

        if (!plan) {
            return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
        }

        // Check if user already has a Stripe Customer ID and Subscription ID
        let stripeCustomerId = null;
        let stripeSubscriptionId = null;

        const { data: subData } = await supabase
            .from('subscriptions')
            .select('stripe_customer_id, stripe_subscription_id, status')
            .eq('user_id', userId)
            .single();

        if (subData?.stripe_customer_id) {
            stripeCustomerId = subData.stripe_customer_id;
            console.log(`[Checkout] Found existing Stripe customer: ${stripeCustomerId}`);
        }

        // Only use subscription_update if they have an active subscription
        if (subData?.stripe_subscription_id && subData?.status === 'active') {
            stripeSubscriptionId = subData.stripe_subscription_id;
            console.log(`[Checkout] Found existing Stripe subscription: ${stripeSubscriptionId}`);
        }

        // Use the request origin for redirect URLs (handles local dev vs production automatically)
        const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

        // Build checkout session options
        const sessionOptions = {
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `${planName} Plan`,
                            description: `Subscription for ${plan.credits} credits/month`,
                        },
                        unit_amount: plan.amount,
                        recurring: {
                            interval: 'month',
                        },
                    },
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            success_url: `${origin}/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/billing?canceled=true`,
            metadata: {
                userId: userId,
                planName: planName,
            },
        };

        // If user already has a Stripe customer, link it (prevents duplicate customers)
        if (stripeCustomerId) {
            sessionOptions.customer = stripeCustomerId;
        }

        const session = await stripe.checkout.sessions.create(sessionOptions);

        console.log(`[Checkout] Session created for user ${userId}, plan: ${planName}, customer: ${stripeCustomerId || 'new'}`);

        return NextResponse.json({ sessionId: session.id, url: session.url });
    } catch (err) {
        console.error('Stripe checkout error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
