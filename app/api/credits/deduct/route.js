import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { TOKEN_COSTS } from '@/lib/tokens/costs';

/**
 * POST /api/credits/deduct
 * Deducts tokens from user balance for a given action.
 * Uses atomic RPC when available, falls back to read-then-write.
 * 
 * Body: { action: string }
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
        const { action, metadata } = await req.json();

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

        console.log(`[Deduct] User ${userId} attempting ${action} (cost: ${cost})`);

        // Try atomic decrement via RPC first
        let newBalance = null;
        let usedRpc = false;

        try {
            // increment_balance with negative amount = decrement
            // First check balance
            const { data: tokenData, error: fetchError } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', userId)
                .single();

            if (fetchError && fetchError.code !== 'PGRST116') {
                throw fetchError;
            }

            const currentBalance = tokenData?.balance || 0;

            if (currentBalance < cost) {
                console.log(`[Deduct] Insufficient: has ${currentBalance}, needs ${cost}`);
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

            // Atomic decrement
            const { error: rpcError } = await supabase.rpc('increment_balance', {
                uid: userId,
                amount: -cost
            });

            if (!rpcError) {
                usedRpc = true;
                // Fetch updated balance
                const { data: updated } = await supabase
                    .from('user_tokens')
                    .select('balance')
                    .eq('user_id', userId)
                    .single();

                newBalance = updated?.balance ?? (currentBalance - cost);
                console.log(`[Deduct] ✅ RPC deducted ${cost} for ${action}. New balance: ${newBalance}`);
            } else {
                console.warn(`[Deduct] RPC failed, using fallback:`, rpcError.message);
            }
        } catch (rpcErr) {
            console.warn(`[Deduct] RPC error, using fallback:`, rpcErr.message);
        }

        // Fallback: read-then-write (only if RPC failed)
        if (!usedRpc) {
            const { data: tokenData, error: fetchError } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', userId)
                .single();

            if (fetchError && fetchError.code !== 'PGRST116') {
                throw fetchError;
            }

            const currentBalance = tokenData?.balance || 0;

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

            newBalance = currentBalance - cost;

            const { error: updateError } = await supabase
                .from('user_tokens')
                .upsert(
                    {
                        user_id: userId,
                        balance: newBalance,
                        updated_at: new Date().toISOString()
                    },
                    { onConflict: 'user_id' }
                );

            if (updateError) {
                throw updateError;
            }

            console.log(`[Deduct] ✅ Fallback deducted ${cost} for ${action}. New balance: ${newBalance}`);
        }

        // Log the transaction (fire and forget)
        try {
            await supabase.from('credit_transactions').insert({
                user_id: userId,
                action,
                amount: -cost,
                description: `Used ${cost} tokens for ${action}`,
                metadata: metadata || null,
                created_at: new Date().toISOString()
            });
        } catch (logError) {
            console.error('[Deduct] Failed to log credit transaction:', logError);
        }

        return NextResponse.json({
            success: true,
            newBalance,
            cost,
            action
        });
    } catch (error) {
        console.error('[Deduct] Error in token deduction:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
