import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';

function buildChatUsageTransactions(rows = []) {
    return rows
        .filter((row) => row.status === 'settled' && (row.actual_cost || 0) > 0)
        .map((row) => ({
            id: `chat-usage-${row.request_id}`,
            user_id: row.user_id,
            amount: -row.actual_cost,
            action: 'CHAT_USAGE',
            description: row.metadata?.billingBreakdown?.explanation || `Used ${row.actual_cost} credits for Content Studio chat`,
            metadata: {
                ...(row.metadata || {}),
                requestId: row.request_id,
                actualCost: row.actual_cost,
                reservedCost: row.reserved_cost,
                refundedCost: row.refunded_cost,
                chatTitle: row.metadata?.chatTitle || 'Content Studio',
            },
            created_at: row.updated_at || row.created_at,
        }));
}

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const limit = parseInt(searchParams.get('limit') || '50', 10);
        const auth = await requireAuth(req);
        if (auth.error) {
            return auth.error;
        }
        const { userId } = auth;

        const [creditResult, reservationResult] = await Promise.all([
            supabase
                .from('credit_transactions')
                .select('id, user_id, amount, action, description, metadata, created_at')
                .eq('user_id', userId)
                .not('action', 'in', '("CHAT_RESERVE","CHAT_REFUND")')
                .order('created_at', { ascending: false })
                .limit(limit),
            supabase
                .from('chat_credit_reservations')
                .select('request_id, user_id, status, reserved_cost, actual_cost, refunded_cost, metadata, created_at, updated_at')
                .eq('user_id', userId)
                .order('updated_at', { ascending: false })
                .limit(limit)
        ]);

        if (creditResult.error) {
            console.error('Error fetching transactions:', creditResult.error);
            return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
        }

        if (reservationResult.error) {
            console.error('Error fetching chat reservations:', reservationResult.error);
            return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
        }

        const transactions = [
            ...(creditResult.data || []),
            ...buildChatUsageTransactions(reservationResult.data || []),
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, limit);

        return NextResponse.json({ transactions });
    } catch (error) {
        console.error('Error in transactions GET API:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
