import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function POST(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !payload.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.id;
        const body = await request.json();
        const { platform, creator_name, creator_id, watchlist_name } = body;

        if (!platform || !creator_id || !watchlist_name) {
            return NextResponse.json({ error: 'Missing required fields: platform, creator_id, or watchlist_name' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('watchlists_data')
            .insert([
                {
                    platform,
                    user_id: userId,
                    creator_name,
                    creator_id,
                    watchlist_name,
                    created_at: new Date().toISOString(),
                },
            ])
            .select();

        if (error) {
            console.error('Supabase error inserting watchlist data:', error);
            return NextResponse.json({ error: error.message, details: error }, { status: 500 });
        }

        return NextResponse.json(data[0], { status: 201 });
    } catch (err) {
        console.error('Error processing POST watchlist:', err);
        return NextResponse.json({ error: err.message || 'Invalid request' }, { status: 500 });
    }
}

export async function GET(request) {
    if (!supabase) {
        return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 });
    }

    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;
        const payload = await verifyToken(token);

        if (!payload || !payload.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = payload.id;

        const { data, error } = await supabase
            .from('watchlists_data')
            .select('*')
            .eq('user_id', userId);

        if (error) {
            console.error('Supabase error fetching watchlist data:', error);
            return NextResponse.json({ error: error.message, details: error }, { status: 500 });
        }

        return NextResponse.json(data);
    } catch (err) {
        console.error('Error processing GET watchlist:', err);
        return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
    }
}
