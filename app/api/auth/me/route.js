import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { decrypt } from '@/lib/crypto';

export async function GET() {
    try {
        if (!supabase) {
            return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
        }

        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const payload = await verifyToken(token);

        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const { data: user, error } = await supabase
            .from('users')
            .select('fullname, username, id, first_name, last_name')
            .eq('id', payload.id)
            .single();

        if (error || !user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        user.username = decrypt(user.username);

        // Use fullname if available, otherwise extract first name from username/email
        const displayName = user.fullname ||
            (user.username?.includes('@') ? user.username.split('@')[0] : user.username) ||
            'Creator';

        return NextResponse.json({
            user: {
                ...user,
                fullname: displayName
            }
        }, { status: 200 });

    } catch (error) {
        console.error('Auth check error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
