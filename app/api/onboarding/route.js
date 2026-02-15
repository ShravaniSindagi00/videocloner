import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabase';
import { verifyToken } from '@/lib/auth';

export async function POST(req) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;

        if (!token) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        const decoded = await verifyToken(token);

        if (!decoded || !decoded.sub) {
            return NextResponse.json(
                { error: 'Invalid session' },
                { status: 401 }
            );
        }

        const { firstName, lastName, creatorType, niche } = await req.json();

        if (!firstName || !lastName || !creatorType || !niche) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        const { error } = await supabase
            .from('users')
            .update({
                first_name: firstName,
                last_name: lastName,
                creator_type: creatorType,
                primary_niche: niche,
                onboarding_completed: true,
            })
            .eq('id', decoded.sub);

        if (error) {
            console.error('Supabase error:', error);

            return NextResponse.json(
                { error: 'Failed to save onboarding data' },
                { status: 500 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error(err);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
