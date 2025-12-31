
import { YoutubeTranscript } from 'youtube-transcript';
import { NextResponse } from 'next/server';

export async function POST(req) {
    try {
        const body = await req.json();
        const { videoId } = body;

        if (!videoId) {
            return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
        }

        // Fetch transcript
        // Note: YoutubeTranscript throws error if disabled/unavailable
        const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);

        // Combine text
        const fullText = transcriptItems.map(item => item.text).join(' ');

        return NextResponse.json({
            success: true,
            transcript: fullText
        });

    } catch (error) {
        console.error('Transcript Fetch Error:', error);

        let errorMessage = 'Failed to fetch transcript';
        if (error.message.includes('Transcript is disabled')) {
            errorMessage = 'Captions are disabled for this video.';
        }

        return NextResponse.json(
            { error: errorMessage, details: error.message },
            { status: 500 } // Or 404/403 depending on exact error, but 500 is safe generic
        );
    }
}
