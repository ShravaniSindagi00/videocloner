import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * POST /api/billing-portal
 * Creates a Stripe Customer Portal session for the authenticated user.
 * Allows users to manage their subscription, update payment method, and cancel.
 */
export async function POST(req) {
    try {
        // ... (auth checks) ...
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.sub || payload.id;

        // Look up the user's Stripe Customer ID
        const { data: subData, error: subError } = await supabase
            .from('subscriptions')
            .select('stripe_customer_id, tier')
            .eq('user_id', userId)
            .single();

        if (subError || !subData?.stripe_customer_id) {
            console.log(`[Billing Portal] No Stripe customer found for user ${userId}`);

            if (subData?.tier && subData.tier !== 'free') {
                return NextResponse.json(
                    { error: 'Your subscription is managed manually. Please contact support to make changes.' },
                    { status: 400 }
                );
            }

            return NextResponse.json(
                { error: 'No active subscription found. Please subscribe to a plan first.' },
                { status: 404 }
            );
        }

        // Use the request origin for return URL (handles local dev vs production automatically)
        const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

        // Create a Stripe Customer Portal session
        const portalSession = await stripe.billingPortal.sessions.create({
            customer: subData.stripe_customer_id,
            return_url: `${origin}/billing`,
        });

        console.log(`[Billing Portal] Session created for user ${userId}, customer ${subData.stripe_customer_id}`);

        return NextResponse.json({ url: portalSession.url });
    } catch (err) {
        console.error('[Billing Portal] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
