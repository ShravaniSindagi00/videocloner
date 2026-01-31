import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function PUT(req) {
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

        const body = await req.json();
        const { first_name, last_name, fullname } = body;

        // Construct update object with only defined fields
        const updates = {};
        if (first_name !== undefined) updates.first_name = first_name;
        if (last_name !== undefined) updates.last_name = last_name;
        if (fullname !== undefined) updates.fullname = fullname;

        // If no valid updates, return early
        if (Object.keys(updates).length === 0) {
             return NextResponse.json({ message: 'No changes provided' }, { status: 200 });
        }

        const { data, error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', payload.id)
            .select('id, username, fullname, first_name, last_name')
            .single();

        if (error) {
            console.error('Update user error:', error);
            return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
        }

        return NextResponse.json({
            message: 'Profile updated successfully',
            user: data
        }, { status: 200 });

    } catch (error) {
        console.error('Profile update error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
