import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { TOKEN_COSTS } from '@/lib/tokens/costs';

/**
 * POST /api/credits/deduct
 * Deducts tokens from user balance for a given action.
 * 
 * Body: { action: string }
 * - action must be a valid key from TOKEN_COSTS
 * 
 * Returns: { success, newBalance, cost } or error
 */
export async function POST(req) {
    try {
        // Authenticate user
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !(payload.sub || payload.id)) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        const userId = payload.sub || payload.id;
        const { action } = await req.json();

        if (!action) {
            return NextResponse.json(
                { error: 'Action is required' },
                { status: 400 }
            );
        }

        const cost = TOKEN_COSTS[action];
        if (cost === undefined) {
            return NextResponse.json(
                { error: `Unknown action: ${action}` },
                { status: 400 }
            );
        }

        // Fetch current balance from user_tokens
        const { data: tokenData, error: fetchError } = await supabase
            .from('user_tokens')
            .select('balance')
            .eq('user_id', userId)
            .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
            throw fetchError;
        }

        const currentBalance = tokenData?.balance || 0;

        // Check if user has enough tokens
        if (currentBalance < cost) {
            return NextResponse.json(
                {
                    error: 'Insufficient tokens',
                    required: cost,
                    available: currentBalance,
                    action
                },
                { status: 402 }
            );
        }

        const newBalance = currentBalance - cost;

        // Deduct tokens
        const { data: updatedData, error: updateError } = await supabase
            .from('user_tokens')
            .upsert(
                {
                    user_id: userId,
                    balance: newBalance,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'user_id' }
            )
            .select()
            .single();

        if (updateError) {
            throw updateError;
        }

        // Log the transaction (fire and forget — don't fail the request if logging fails)
        try {
            await supabase.from('token_transactions').insert({
                user_id: userId,
                action,
                amount: -cost,
                balance_after: newBalance,
                description: `Used ${cost} tokens for ${action}`,
                created_at: new Date().toISOString()
            });
        } catch (logError) {
            console.error('Failed to log token transaction:', logError);
        }

        return NextResponse.json({
            success: true,
            newBalance: updatedData.balance,
            cost,
            action
        });
    } catch (error) {
        console.error('Error in token deduction:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
