import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const creatorId = searchParams.get('creatorId');
  const limit = Math.min(Number(searchParams.get('limit') || 30), 100);
  const cursor = searchParams.get('cursor'); // published_at cursor (ISO)

  if (!creatorId) {
    return NextResponse.json({ error: 'creatorId required' }, { status: 400 });
  }

  let query = supabase
    .from('video_metrics')
    .select('*')
    .eq('creator_id', creatorId)
    .order('published_at', { ascending: false })
    .limit(limit);

  if (cursor) {
    query = query.lt('published_at', cursor);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const nextCursor = data?.length ? data[data.length - 1].published_at : null;

  return NextResponse.json({
    items: data || [],
    nextCursor,
  });
}
