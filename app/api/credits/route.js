import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
        }

        // Read from user_tokens (single source of truth)
        const { data: utData, error: utError } = await supabase
            .from('user_tokens')
            .select('balance')
            .eq('user_id', userId)
            .single();

        if (!utError && utData) {
            return NextResponse.json({ balance: utData.balance });
        }

        // Fallback to 0 if not found
        return NextResponse.json({ balance: 0 });
    } catch (error) {
        console.error('Error in credits GET API:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}


