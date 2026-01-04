
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request) {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('yt_access_token')?.value;

    if (!accessToken) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    try {
        // 1. Fetch Demographics (Age Group)
        const ageRes = await fetch(
            'https://youtubeanalytics.googleapis.com/v2/reports?' +
            new URLSearchParams({
                ids: 'channel==MINE',
                startDate: '2020-01-01', // Look back far enough to get aggregate data
                endDate: new Date().toISOString().split('T')[0],
                metrics: 'viewerPercentage',
                dimensions: 'ageGroup',
                sort: 'ageGroup'
            }),
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const ageData = await ageRes.json();

        // 2. Fetch Demographics (Gender)
        const genderRes = await fetch(
            'https://youtubeanalytics.googleapis.com/v2/reports?' +
            new URLSearchParams({
                ids: 'channel==MINE',
                startDate: '2020-01-01',
                endDate: new Date().toISOString().split('T')[0],
                metrics: 'viewerPercentage',
                dimensions: 'gender',
                sort: 'gender'
            }),
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const genderData = await genderRes.json();

        // 3. Fetch Geography (Country)
        const countryRes = await fetch(
            'https://youtubeanalytics.googleapis.com/v2/reports?' +
            new URLSearchParams({
                ids: 'channel==MINE',
                startDate: '2020-01-01', // Last ~30 days is usually better for geography trends but aggregate is safer for "Audience" overview
                endDate: new Date().toISOString().split('T')[0],
                metrics: 'views',
                dimensions: 'country',
                sort: '-views',
                maxResults: '10'
            }),
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const countryData = await countryRes.json();

        // 4. Transform Response
        // YouTube API returns rows: [[ageGroup, viewerPercentage], ...]

        const ageGroups = (ageData.rows || []).map(row => ({
            name: row[0].replace('age', ''), // transform "age18-24" -> "18-24"
            value: row[1]
        }));

        const genders = (genderData.rows || []).map(row => ({
            name: row[0].charAt(0).toUpperCase() + row[0].slice(1),
            value: row[1]
        }));

        const countries = (countryData.rows || []).map(row => ({
            name: row[0],
            value: row[1]
        }));


        return NextResponse.json({
            age: ageGroups,
            gender: genders,
            country: countries,
            hasData: ageGroups.length > 0 || genders.length > 0 || countries.length > 0
        });

    } catch (error) {
        console.error('YouTube Analytics API Error:', error);
        // Don't fail the whole page if analytics fails (permissions might be missing)
        return NextResponse.json({ error: 'Failed to fetch analytics', details: error.message }, { status: 500 });
    }
}
