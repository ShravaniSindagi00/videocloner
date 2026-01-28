import { NextResponse } from 'next/server';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const videoId = searchParams.get('videoId');

  if (!videoId) {
    return NextResponse.json({ error: 'Video ID required' }, { status: 400 });
  }

  try {
    // Testing the shorts URL. YouTube redirects regular videos to /watch?v=
    // We use a user-agent to ensure we get the desktop/mobile site response that includes redirects
    const response = await fetch(`https://www.youtube.com/shorts/${videoId}`, {
      method: 'HEAD',
      redirect: 'manual',
    });

    // 200 = Short, 301/302/303 = Regular Video (Redirected)
    const isShort = response.status === 200;

    return NextResponse.json({ videoId, isShort });
  } catch (error) {
    console.error('Shorts detection error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
