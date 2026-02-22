import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('subscriptions')
            .select('user_id, tier, status, canceled_at, current_period_end, created_at, updated_at, stripe_customer_id')
            .eq('user_id', userId)
            .single();

        if (error && error.code === 'PGRST116') {
            // No subscription found — return default free tier
            return NextResponse.json({
                subscription: {
                    tier: 'free',
                    status: 'active',
                    created_at: null,
                    updated_at: null
                }
            });
        }

        if (error) {
            console.error('Error fetching subscription:', error);
            return NextResponse.json({ error: 'Failed to fetch subscription' }, { status: 500 });
        }

        return NextResponse.json({ subscription: data });
    } catch (error) {
        console.error('Error in subscription GET API:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
