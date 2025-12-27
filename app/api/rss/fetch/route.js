import Parser from 'rss-parser';
import { NextResponse } from 'next/server';

const parser = new Parser({
    customFields: {
        item: ['media:thumbnail', 'media:content']
    }
});

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const url = searchParams.get('url');

        if (!url) {
            return NextResponse.json(
                { error: 'URL parameter is required' },
                { status: 400 }
            );
        }

        const feed = await parser.parseURL(url);

        const items = feed.items.map(item => ({
            title: item.title,
            link: item.link,
            pubDate: item.pubDate || item.isoDate,
            contentSnippet: item.contentSnippet || item.content?.substring(0, 200),
            content: item.content,
            author: item.creator || item.author,
            categories: item.categories || [],
            guid: item.guid || item.link
        }));

        return NextResponse.json({
            success: true,
            items,
            metadata: {
                title: feed.title,
                description: feed.description,
                link: feed.link,
                lastBuildDate: feed.lastBuildDate
            }
        });
    } catch (error) {
        console.error('RSS fetch error:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
