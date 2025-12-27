import { NextResponse } from 'next/server';
import { trendService } from '@/lib/trendService';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const niche = searchParams.get('niche') || 'lifestyle';
    const location = searchParams.get('location') || 'US';

    try {
        const trends = await trendService.aggregateTrends(niche, location);

        return NextResponse.json({
            trends,
            timestamp: new Date().toISOString(),
            niche,
            location
        });
    } catch (error) {
        console.error('Trend Radar API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch trends' }, { status: 500 });
    }
}
