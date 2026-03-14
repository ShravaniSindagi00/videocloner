import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    const payload = await verifyToken(token);

    if (!payload || !(payload.sub || payload.id)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = Number(payload.sub || payload.id);
    const { searchParams } = new URL(req.url);
    const requestId = searchParams.get('requestId');

    if (!requestId) {
      return NextResponse.json({ error: 'requestId is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('chat_credit_reservations')
      .select('request_id, status, reserved_cost, actual_cost, refunded_cost, balance_after_reserve, metadata, created_at, updated_at')
      .eq('request_id', requestId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Charge record not found' }, { status: 404 });
    }

    return NextResponse.json({
      charge: {
        requestId: data.request_id,
        status: data.status,
        reservedCost: data.reserved_cost,
        actualCost: data.actual_cost ?? 0,
        refundedCost: data.refunded_cost ?? 0,
        balanceAfter: data.balance_after_reserve,
        metadata: data.metadata || {},
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
