// RSS Feed Management Library

import { Storage } from './storage';

const FEEDS_KEY = 'sa_rss_feeds';
const FEED_ITEMS_KEY = 'sa_feed_items';

// Get all saved RSS feeds
export function getFeeds() {
    return Storage.get(FEEDS_KEY, []);
}

// Add a new RSS feed
export function addFeed(feed) {
    const feeds = getFeeds();
    const newFeed = {
        id: `feed_${Date.now()}`,
        url: feed.url,
        name: feed.name,
        category: feed.category || 'general',
        tags: feed.tags || [],
        isActive: true,
        addedAt: new Date().toISOString(),
        lastFetchedAt: null,
        itemCount: 0
    };

    feeds.push(newFeed);
    Storage.set(FEEDS_KEY, feeds);
    return newFeed;
}

// Update feed
export function updateFeed(feedId, updates) {
    const feeds = getFeeds();
    const index = feeds.findIndex(f => f.id === feedId);

    if (index !== -1) {
        feeds[index] = { ...feeds[index], ...updates };
        Storage.set(FEEDS_KEY, feeds);
        return feeds[index];
    }
    return null;
}

// Delete feed
export function deleteFeed(feedId) {
    const feeds = getFeeds();
    const filtered = feeds.filter(f => f.id !== feedId);
    Storage.set(FEEDS_KEY, filtered);

    // Also remove associated items
    const items = getFeedItems();
    const filteredItems = items.filter(item => item.feedId !== feedId);
    Storage.set(FEED_ITEMS_KEY, filteredItems);
}

// Toggle feed active status
export function toggleFeedActive(feedId) {
    const feeds = getFeeds();
    const feed = feeds.find(f => f.id === feedId);

    if (feed) {
        feed.isActive = !feed.isActive;
        Storage.set(FEEDS_KEY, feeds);
        return feed;
    }
    return null;
}

// Get feed items (cached)
export function getFeedItems(feedId = null) {
    const items = Storage.get(FEED_ITEMS_KEY, []);

    if (feedId) {
        return items.filter(item => item.feedId === feedId);
    }

    return items;
}

// Save feed items
export function saveFeedItems(feedId, items) {
    const existingItems = getFeedItems();

    // Remove old items from this feed
    const filtered = existingItems.filter(item => item.feedId !== feedId);

    // Add new items
    const newItems = items.map(item => ({
        ...item,
        feedId,
        id: `item_${feedId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        savedAt: new Date().toISOString()
    }));

    const allItems = [...filtered, ...newItems];

    // Keep only last 500 items total
    const sorted = allItems.sort((a, b) =>
        new Date(b.pubDate || b.savedAt) - new Date(a.pubDate || a.savedAt)
    );

    Storage.set(FEED_ITEMS_KEY, sorted.slice(0, 500));

    // Update feed's lastFetchedAt and itemCount
    updateFeed(feedId, {
        lastFetchedAt: new Date().toISOString(),
        itemCount: newItems.length
    });
}

// Fetch and parse RSS feed
export async function fetchRSSFeed(url) {
    try {
        const response = await fetch(`/api/rss/fetch?url=${encodeURIComponent(url)}`);
        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                items: data.items,
                metadata: data.metadata
            };
        }

        return { success: false, error: data.error };
    } catch (error) {
        console.error('RSS fetch error:', error);
        return { success: false, error: error.message };
    }
}

// Fetch all active feeds
export async function fetchAllFeeds() {
    const feeds = getFeeds().filter(f => f.isActive);
    const results = [];

    for (const feed of feeds) {
        const result = await fetchRSSFeed(feed.url);

        if (result.success) {
            saveFeedItems(feed.id, result.items);
            results.push({
                feedId: feed.id,
                success: true,
                itemCount: result.items.length
            });
        } else {
            results.push({
                feedId: feed.id,
                success: false,
                error: result.error
            });
        }
    }

    return results;
}

// Get trending topics from feed items
export function analyzeTrendingTopics(daysBack = 7) {
    const items = getFeedItems();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);

    // Filter recent items
    const recentItems = items.filter(item => {
        const pubDate = new Date(item.pubDate || item.savedAt);
        return pubDate >= cutoffDate;
    });

    // Extract keywords from titles and content
    const keywords = {};

    recentItems.forEach(item => {
        const text = `${item.title} ${item.contentSnippet || ''}`.toLowerCase();

        // Simple keyword extraction (can be enhanced)
        const words = text.match(/\b[a-z]{4,}\b/g) || [];

        words.forEach(word => {
            // Filter out common words
            const stopWords = ['this', 'that', 'with', 'from', 'have', 'will', 'your', 'they', 'what', 'about', 'which', 'there', 'their', 'would', 'make', 'more'];

            if (!stopWords.includes(word)) {
                keywords[word] = (keywords[word] || 0) + 1;
            }
        });
    });

    // Sort by frequency
    const sorted = Object.entries(keywords)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([word, count]) => ({ keyword: word, mentions: count }));

    return sorted;
}

// Get content ideas from feeds
export function generateContentIdeasFromFeeds() {
    const items = getFeedItems();
    const recent = items.slice(0, 10);

    return recent.map(item => ({
        title: item.title,
        source: item.feedName || 'RSS Feed',
        link: item.link,
        pubDate: item.pubDate,
        snippet: item.contentSnippet
    }));
}
