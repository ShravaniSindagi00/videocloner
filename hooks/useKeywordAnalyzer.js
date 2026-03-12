import { useState, useCallback } from 'react';
import { cache } from '@/lib/db';
import { Storage } from '@/lib/storage';
import { apiUtil } from '@/lib/api/apiUtil';

/**
 * Advanced Console Logging for Scoring Logic
 */
const logScoring = (keyword, metrics) => {
    console.group(`%c[Keyword Analysis: ${keyword}]`, 'color: #2563eb; font-weight: bold; font-size: 12px;');

    console.group('[1/3] Volume Metrics');
    console.log('Median Views:', metrics.medianViews);
    console.log('Mean Views:', metrics.meanViews);
    console.log('Volume Score (0-100):', metrics.volumeScore);
    console.groupEnd();

    console.group('[2/3] Competition Heuristics');
    console.table({
        'Keyword Length Penalty': metrics.details.lengthBonus,
        'Dominance Ratio (Top5/Median)': metrics.details.dominanceRatio,
        'Freshness Pressure (<90d)': metrics.details.freshnessPressure,
        'Authority Factor (Avg Subs)': metrics.details.authorityFactor
    });
    console.log('Final Competition Score (0-100):', metrics.competitionScore);
    console.groupEnd();

    console.group('[3/3] Overall Final Score');
    console.log('Formula: Volume - (Comp * 0.4) + Bonuses');
    console.log('%cFinal Score: ' + metrics.overallScore, 'color: #16a34a; font-weight: bold; font-size: 14px;');
    console.groupEnd();

    console.groupEnd();
};

export const useKeywordAnalyzer = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const analyze = useCallback(async (keyword) => {
        if (!keyword) return null;

        const cacheKey = `analysis_${keyword.toLowerCase().trim()}`;
        const cached = await cache.get(cacheKey);
        if (cached) return cached;

        setLoading(true);
        setError(null);

        try {
            // STEP 1: Search for top 20 videos
            const searchData = await apiUtil.get('/api/youtube/raw', {
                params: {
                    endpoint: 'search',
                    part: 'snippet',
                    type: 'video',
                    maxResults: 20,
                    q: keyword,
                    relevanceLanguage: 'en'
                }
            });

            if (!searchData.items || searchData.items.length === 0) {
                throw new Error('No videos found for this keyword');
            }

            const videoIds = searchData.items.map(item => item.id.videoId).join(',');
            const channelIds = [...new Set(searchData.items.map(item => item.snippet.channelId))].join(',');

            // STEP 2: Get detailed statistics & channel info (including subs for multiplier)
            const statsData = await apiUtil.get('/api/youtube/raw', {
                params: {
                    endpoint: 'videos',
                    part: 'snippet,statistics,contentDetails',
                    id: videoIds
                }
            });

            // STEP 3: Get channel stats for Views/Subs ratio
            const channelData = await apiUtil.get('/api/youtube/raw', {
                params: {
                    endpoint: 'channels',
                    part: 'statistics',
                    id: channelIds
                }
            });
            const channelStatsMap = channelData.items.reduce((acc, c) => {
                acc[c.id] = parseInt(c.statistics.subscriberCount || 0);
                return acc;
            }, {});

            const items = statsData.items || [];
            if (items.length === 0) throw new Error('Failed to fetch video statistics');

            // --- COMPUTATIONS ---
            const viewCounts = items.map(v => parseInt(v.statistics.viewCount || 0)).sort((a, b) => a - b);
            const medianViews = viewCounts[Math.floor(viewCounts.length / 2)];
            const meanViews = viewCounts.reduce((a, b) => a + b, 0) / viewCounts.length;

            // 1. Volume Score
            let volumeScore = 5;
            if (medianViews >= 1000000) volumeScore = 100;
            else if (medianViews >= 100000) volumeScore = 70;
            else if (medianViews >= 10000) volumeScore = 30;
            else if (medianViews >= 1000) volumeScore = 15;

            // 2. Competition Score Heuristics
            const words = keyword.trim().split(/\s+/).length;
            const lengthBonus = words > 3 ? 15 : 0;

            const top5Avg = viewCounts.slice(-5).reduce((a, b) => a + b, 0) / 5;
            const dominanceRatio = top5Avg / (medianViews || 1);
            const dominanceFactor = Math.min(dominanceRatio * 5, 30);

            const now = new Date();
            const freshCount = items.filter(v => {
                const published = new Date(v.snippet.publishedAt);
                return (now - published) / (1000 * 60 * 60 * 24) < 90;
            }).length;
            const freshnessPressure = (freshCount / items.length) * 20;

            const authorityFactor = Math.min(meanViews / 100000, 20);

            let competitionScore = (50 + dominanceFactor + freshnessPressure + authorityFactor) - lengthBonus;
            competitionScore = Math.max(0, Math.min(100, Math.round(competitionScore)));

            // 3. Final Overall Score
            let longtailBonus = words > 4 ? 10 : (words > 2 ? 5 : 0);
            let freshnessBonus = freshCount > 5 ? 5 : 0;

            let overallScore = volumeScore - (competitionScore * 0.4) + longtailBonus + freshnessBonus;
            overallScore = Math.max(0, Math.min(100, Math.round(overallScore)));

            // 4. Audience Match Heuristic
            // Logic: Compare keyword tokens against existing channel names/categories
            const userCreators = Storage.get('sa_creators', []);
            const nicheKeywords = userCreators.map(c => c.name.toLowerCase().split(' ')).flat();
            const queryTokens = keyword.toLowerCase().split(' ');
            const matchedTokens = queryTokens.filter(t => nicheKeywords.includes(t));
            const audienceMatch = Math.min(Math.round((matchedTokens.length / queryTokens.length) * 100) + 20, 100);

            const result = {
                keyword,
                overallScore,
                volumeScore,
                competitionScore,
                medianViews,
                meanViews,
                volumeLabel: volumeScore >= 70 ? 'Very High' : (volumeScore >= 30 ? 'High' : (volumeScore >= 15 ? 'Medium' : 'Low')),
                competitionLabel: competitionScore >= 70 ? 'High' : (competitionScore >= 40 ? 'Medium' : 'Low'),
                audienceMatch,
                videos: items.map(v => {
                    const views = parseInt(v.statistics.viewCount || 0);
                    const subs = channelStatsMap[v.snippet.channelId] || 1;
                    const multiplier = views / subs;
                    return {
                        id: v.id,
                        title: v.snippet.title,
                        thumbnail: v.snippet.thumbnails.medium?.url,
                        channel: v.snippet.channelTitle,
                        channelId: v.snippet.channelId,
                        views,
                        subs,
                        multiplier: multiplier.toFixed(1),
                        publishedAt: v.snippet.publishedAt,
                        isOutlier: multiplier > 3,
                        isDominant: views > (medianViews * 2),
                        isNew: (now - new Date(v.snippet.publishedAt)) / (1000 * 60 * 60 * 24) < 30
                    };
                }),
                details: {
                    lengthBonus,
                    dominanceRatio: dominanceRatio.toFixed(2),
                    freshnessPressure: Math.round(freshnessPressure),
                    authorityFactor: Math.round(authorityFactor)
                }
            };

            logScoring(keyword, result);
            await cache.set(cacheKey, result);
            return result;

        } catch (err) {
            console.error('[Analyzer Error]', err);
            setError(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const getAutocomplete = useCallback(async (q) => {
        try {
            const modifiers = ['best', 'how to', 'for beginners', '2025', 'vs', 'tutorial', 'review'];
            return modifiers.map(m => `${q} ${m}`);
        } catch (e) {
            return [];
        }
    }, []);

    return { analyze, getAutocomplete, loading, error };
};
