import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
        }

        // 1. Try to fetch from the new user_tokens table
        const { data: utData, error: utError } = await supabase
            .from('user_tokens')
            .select('balance')
            .eq('user_id', userId)
            .single();

        if (!utError && utData) {
            return NextResponse.json({ balance: utData.balance });
        }

        // 2. Fallback to the legacy credits table
        const { data: creditsData, error: creditsError } = await supabase
            .from('credits')
            .select('balance')
            .eq('user_id', userId)
            .single();

        if (!creditsError && creditsData) {
            return NextResponse.json({ balance: creditsData.balance });
        }

        // 3. Fallback to 0 if both fail
        return NextResponse.json({ balance: 0 });
    } catch (error) {
        console.error('Error in credits GET API:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req) {
    try {
        const { userId, balance } = await req.json();

        if (!userId || balance === undefined) {
            return NextResponse.json({ error: 'userId and balance are required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('user_tokens')
            .upsert({
                user_id: userId,
                balance: balance,
                updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error('Error in POST credits:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(req) {
    try {
        const { userId, amount } = await req.json();

        if (!userId || amount === undefined) {
            return NextResponse.json({ error: 'userId and amount are required' }, { status: 400 });
        }

        // Fetch current balance
        const { data: current, error: fetchError } = await supabase
            .from('user_tokens')
            .select('balance')
            .eq('user_id', userId)
            .single();

        if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

        const newBalance = (current?.balance || 0) + amount;

        const { data, error } = await supabase
            .from('user_tokens')
            .upsert({
                user_id: userId,
                balance: Math.max(0, newBalance), // Ensure balance doesn't go below 0
                updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, newBalance: data.balance });
    } catch (error) {
        console.error('Error in PUT credits:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
