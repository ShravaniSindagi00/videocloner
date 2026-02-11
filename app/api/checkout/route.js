import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(req) {
    try {
        const { planName, price, userId } = await req.json();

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

        const session = await stripe.checkout.sessions.create({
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
            success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/billing?canceled=true`,
            metadata: {
                userId: userId,
                planName: planName,
            },
        });

        return NextResponse.json({ sessionId: session.id, url: session.url });
    } catch (err) {
        console.error('Stripe error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
