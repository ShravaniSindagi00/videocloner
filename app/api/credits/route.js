import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';

export async function GET(req) {
    try {
        const auth = await requireAuth(req);
        if (auth.error) {
            return auth.error;
        }
        const { userId } = auth;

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

