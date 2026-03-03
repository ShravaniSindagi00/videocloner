'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';
import useAuth from '@/hooks/useAuth';
import { YouTube } from '@/lib/youtube';
import { Instagram } from '@/lib/instagram';
import { TikTok } from '@/lib/tiktok';
import { Analytics } from '@/lib/analytics';
import { fetchAllFeeds, getFeedItems, getFeeds } from '@/lib/rss-feed';
import Skeleton from '@mui/material/Skeleton';

function CompetitorAnalyticsContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    // Get params from URL
    const id = searchParams.get('id');
    const initialPlatform = searchParams.get('platform') || 'instagram';

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [competitor, setCompetitor] = useState(null);
    const [platform, setPlatform] = useState(initialPlatform);
    const [error, setError] = useState(null);
    const { user, loading: authLoading } = useAuth();
    const [userStats, setUserStats] = useState({});
    const [videosLoading, setVideosLoading] = useState(true);

    // Load videos for this competitor
    const [competitorVideos, setCompetitorVideos] = useState([]);
    const [allCreators, setAllCreators] = useState([]);
    const [blogPosts, setBlogPosts] = useState([]);
    const [watchlists, setWatchlists] = useState({});
    const [activeWatchlist, setActiveWatchlist] = useState('');
    const [watchlistDropdownOpen, setWatchlistDropdownOpen] = useState(false);

    const fetchVideos = async (compData, platformName) => {
        setVideosLoading(true);
        try {
            let newVideos = [];
            let query = platformName === 'youtube' ? (compData.id || compData.handle) : (compData.handle || compData.username);

            // Clean up handle if needed
            if (query && query.startsWith('@') && platformName !== 'tiktok') query = query.substring(1);

            if (platformName === 'youtube') {
                if (compData.id) {
                    newVideos = await YouTube.fetchVideos(compData.id);
                } else {
                    const resolved = await YouTube.resolveChannel(query);
                    newVideos = await YouTube.fetchVideos(resolved.id);
                }
            } else if (platformName === 'instagram') {
                newVideos = await Instagram.fetchVideos(query);
            } else if (platformName === 'tiktok') {
                newVideos = await TikTok.fetchVideos(query);
            }

            if (newVideos.length > 0) {
                // augment videos with platform
                newVideos = newVideos.map(v => ({ ...v, platform: platformName }));

                const currentAllVideos = Storage.get('sa_videos', []);
                // Remove old videos for this creator AND platform to avoid stale data piling up
                const otherVideos = currentAllVideos.filter(v =>
                    !(String(v.creatorId) === String(compData.id) && v.platform === platformName)
                );

                const analyzedNew = Analytics.analyze(newVideos, 3.0, 2000, [compData]);

                // FIX: Cap to 20 most-recent videos per creator to prevent localStorage quota overflow.
                // Sort newest first, then slice — so only the freshest 20 are kept.
                const analyzedCapped = analyzedNew
                    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
                    .slice(0, 20);

                const updatedAllVideos = [...otherVideos, ...analyzedCapped];

                Storage.set('sa_videos', updatedAllVideos);

                // Update local state (already sorted)
                setCompetitorVideos(analyzedCapped);
            }

            // Also check for matching RSS feeds
            const feeds = getFeeds();
            const matchingFeeds = feeds.filter(f =>
                (f.name || f.title || '').toLowerCase().includes(compData.name.toLowerCase()) ||
                compData.name.toLowerCase().includes((f.name || f.title || '').toLowerCase())
            );

            let blogs = [];
            if (matchingFeeds.length > 0) {
                for (const feed of matchingFeeds) {
                    const items = getFeedItems(feed.id);
                    blogs = [...blogs, ...items];
                }
                // Sort by date (assuming pubDate exists, or just take first few)
                blogs.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
                blogs = blogs.slice(0, 5);
            }
            setBlogPosts(blogs);

        } catch (e) {
            console.error('Failed to fetch videos:', e);
            // Don't set global error here to avoid blocking stats view
        } finally {
            setVideosLoading(false);
        }
    };

    // Sync platform with URL params
    useEffect(() => {
        const urlPlatform = searchParams.get('platform');
        if (urlPlatform && urlPlatform !== platform) {
            setPlatform(urlPlatform);
            setStats(null); // Clear incompatible stats
            setVideosLoading(true);
            setLoading(true);
        }
    }, [searchParams, platform]);

    useEffect(() => {
        if (authLoading) return;

        const fetchData = async () => {
            // Load stored data
            let creators = [];
            let watchlistIds = new Set();

            if (user?.id) {
                try {
                    // 1. Fetch all creators
                    const creatorsRes = await fetch(`/api/creators?userId=${user.id}`);
                    if (creatorsRes.ok) {
                        const data = await creatorsRes.json();
                        creators = data.map(c => ({
                            id: c.id,
                            name: c.name,
                            platform: c.platform,
                            subscriberCount: c.subscriber_count,
                            avatar: c.avatar_url,
                            handle: c.handle || c.name,
                        }));
                    }

                    // 2. Fetch all watchlist entries to strictly filter
                    const watchlistRes = await fetch('/api/watchlists');
                    if (watchlistRes.ok) {
                        const watchlistData = await watchlistRes.json();
                        watchlistIds = new Set(watchlistData.map(item => String(item.creator_id)));

                        // Group watchlists
                        const groups = {};
                        watchlistData.forEach(item => {
                            if (!groups[item.watchlist_name]) groups[item.watchlist_name] = [];
                            // Find the creator in our full list
                            const c = creators.find(cre => String(cre.id) === String(item.creator_id));
                            if (c) {
                                if (!groups[item.watchlist_name].find(existing => String(existing.id) === String(c.id))) {
                                    groups[item.watchlist_name].push(c);
                                }
                            }
                        });
                        setWatchlists(groups);

                        // Set active watchlist if none set
                        if (watchlistData.length > 0) {
                            const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);
                            if (groups[platformName]) {
                                setActiveWatchlist(platformName);
                            } else {
                                setActiveWatchlist(Object.keys(groups)[0]);
                            }
                        }
                    }

                    // 3. Filter creators list for the state
                    creators = creators.filter(c => watchlistIds.has(String(c.id)));

                    // Update local cache
                    Storage.set('sa_creators', creators);

                } catch (err) {
                    console.error('Error fetching creators or watchlists:', err);
                    creators = Storage.get('sa_creators', []);
                }
            } else {
                creators = Storage.get('sa_creators', []);
            }

            const allVideos = Storage.get('sa_videos', []);
            const mySocialStats = Storage.get('sa_real_stats', {});

            setAllCreators(creators); // Store for use in handlers
            setUserStats(mySocialStats);

            // Find competitor in storage
            if (id) {
                // Use String comparison to handle numeric IDs from TikTok/IG
                const found = creators.find(c => String(c.id) === String(id));

                if (found) {
                    setCompetitor(found);

                    // Filter videos for this creator AND platform
                    const vids = allVideos.filter(v =>
                        String(v.creatorId) === String(id) &&
                        (v.platform === platform || (!v.platform && platform === 'youtube')) // Fallback for old YT vids
                    );

                    // Deduplicate vids by ID before storing in state
                    const uniqueVids = [];
                    const seenIds = new Set();
                    for (const v of vids) {
                        if (!seenIds.has(v.id)) {
                            seenIds.add(v.id);
                            uniqueVids.push(v);
                        }
                    }

                    // Sort by date desc
                    uniqueVids.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
                    setCompetitorVideos(uniqueVids);

                    if (uniqueVids.length > 0) {
                        setVideosLoading(false);
                    } else {
                        setVideosLoading(true);
                    }

                    if (found.platform && !searchParams.get('platform')) {
                        setPlatform(found.platform);
                    }

                    fetchCompetitorStats(found, platform);

                    if (uniqueVids.length === 0) {
                        fetchVideos(found, platform);
                    }
                } else {
                    console.error('[CompetitorAnalytics] Error: Competitor ID matches nothing in storage.');
                    setError('Competitor not found in watchlist');
                    setLoading(false);
                }
            } else {
                console.warn('[CompetitorAnalytics] No ID provided in URL params.');
                setError('No competitor specified');
                setLoading(false);
            }
        };

        fetchData();
    }, [id, platform, user, authLoading]);

    // Close watchlist dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (watchlistDropdownOpen && !e.target.closest('.watchlist-dropdown-container')) {
                setWatchlistDropdownOpen(false);
            }
        };
        
        if (watchlistDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [watchlistDropdownOpen]);

    // ... skip to remove console logs in click handler ...
    // No, I need to use a separate replace_file_content for that since it's non-contiguous with the start.
    // I'll handle the useEffect insertion first.

    const fetchCompetitorStats = async (compData, selectedPlatform) => {
        setLoading(true);
        setError(null);

        let handle = null;
        if (selectedPlatform === 'youtube') {
            // Priority: ID -> CustomUrl -> Handle
            handle = compData.id || compData.customUrl || compData.handle;

            // If it looks like a name and not an ID (UC...) or handle (@...), try to format it
            if (handle && !handle.startsWith('UC') && !handle.startsWith('@') && !handle.includes(' ')) {
                // It might be a raw username like 'mkbhd', so add '@'
                handle = '@' + handle;
            }

            // If handle has spaces, it's likely a display name. Clear it to avoid API errors.
            if (handle && handle.includes(' ')) {
                handle = null;
            }
        } else {
            handle = compData.handle || compData.username;
            // TikTok/IG usually expect handle without @ in some APIs, but let's be careful.
            // ScrapeCreators IG: just handle (no @). TikTok: handle or uniqueId.
        }

        // If we still don't have a valid identifier, BUT we have a name, 
        // DO NOT send the name as handle unless desperate, it causes 500s.
        if (!handle && compData.name && !compData.name.includes(' ')) {
            // Only try name if it looks like a username (no spaces)
            handle = selectedPlatform === 'youtube' ? '@' + compData.name : compData.name;
        } else if (!handle) {
            setError(`No valid handle or ID found for ${compData.name}`);
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(
                `/api/social-stats?handle=${encodeURIComponent(handle)}&platform=${selectedPlatform}`
            );
            const data = await response.json();

            if (data.success) {
                setStats(data.stats);
            } else {
                // Try again with fallback if 404 and we have a name
                if (data.error && selectedPlatform === 'youtube' && compData.name && handle !== compData.name) {
                    console.log('Retrying with name...');
                    const retryResp = await fetch(
                        `/api/social-stats?handle=${encodeURIComponent(compData.name)}&platform=${selectedPlatform}`
                    );
                    const retryData = await retryResp.json();
                    if (retryData.success) {
                        setStats(retryData.stats);
                    } else {
                        throw new Error(data.error || 'Failed to fetch stats');
                    }
                } else {
                    throw new Error(data.error || 'Failed to fetch stats');
                }
            }
        } catch (err) {
            setError(err.message);
            setStats(null);
        } finally {
            setLoading(false);
        }
    };

    const refreshData = async () => {
        if (!competitor) return;
        setLoading(true);
        try {
            await Promise.all([
                fetchCompetitorStats(competitor, platform),
                fetchVideos(competitor, platform)
            ]);
        } catch (err) {
            console.error('Refresh failed:', err);
            setError('Failed to refresh data: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const formatNumber = (num) => {
        if (!num) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    const getComparison = (yourValue, theirValue) => {
        if (!yourValue || !theirValue) return null;
        const diff = ((theirValue - yourValue) / yourValue * 100).toFixed(0);
        return {
            diff: parseInt(diff),
            winning: yourValue > theirValue
        };
    };

    // Calculate Real Metrics
    const metrics = (() => {
        // Only show metrics if the platform matches the tracked competitor
        // (Unless we modify the logic to allow cross-platform video aggregation, but for now we safeguard it)
        if (platform !== competitor?.platform) {
            return { engagement: '-', frequency: '-', topVideos: [] };
        }

        if (!competitorVideos || competitorVideos.length === 0) {
            return { engagement: '0.00', frequency: '0', topVideos: [] };
        }

        // 1. True Engagement Rate: SUM(likes + comments) / SUM(views)
        // FIX: Using pooled sums is statistically correct. The old "average of percentages" approach
        // gave equal weight to a 10-view video and a 1M-view video, skewing the result.
        let totalLikesComments = 0;
        let totalViews = 0;

        competitorVideos.forEach(v => {
            if (v.views > 0) {
                totalLikesComments += (v.likes || 0) + (v.comments || 0);
                totalViews += v.views;
            }
        });

        const avgEngagement = totalViews > 0 ? ((totalLikesComments / totalViews) * 100).toFixed(2) : '0.00';

        // 2. Frequency: Videos per week
        let frequency = '0';
        if (competitorVideos.length > 1) {
            const newest = new Date(competitorVideos[0].publishedAt);
            const oldest = new Date(competitorVideos[competitorVideos.length - 1].publishedAt);
            const daysDiff = (newest - oldest) / (1000 * 60 * 60 * 24);
            const weeks = Math.max(daysDiff / 7, 1); // Avoid division by zero
            frequency = (competitorVideos.length / weeks).toFixed(1);
        } else if (competitorVideos.length === 1) {
            frequency = '1.0'; // Approx
        }

        // 3. Top Content
        // 3. Top Content
        const sortedVids = [...competitorVideos].sort((a, b) => (b.views || 0) - (a.views || 0));
        const uniqueVideos = [];
        const seenIds = new Set();
        const seenTitles = new Set();

        for (const v of sortedVids) {
            // Deduplicate by ID and Title
            if (!seenIds.has(v.id) && !seenTitles.has(v.title)) {
                seenIds.add(v.id);
                seenTitles.add(v.title);
                uniqueVideos.push(v);
            }
            if (uniqueVideos.length >= 6) break;
        }

        const topVideos = uniqueVideos;

        return { engagement: avgEngagement, frequency, topVideos };
    })();

    const myStats = userStats?.[platform];

    // Helper to proxy images if needed (Instagram/TikTok/Facebook)
    const getProxyUrl = (url) => {
        if (!url) return '';
        if (typeof url !== 'string') return '';

        // Check if it's an Instagram or TikTok URL that needs proxying
        // (fbcdn.net, cdninstagram.com, tiktokcdn.com)
        const needsProxy = url.includes('fbcdn.net') ||
            url.includes('cdninstagram.com') ||
            url.includes('tiktokcdn.com') ||
            platform === 'instagram' ||
            platform === 'tiktok';

        if (needsProxy) {
            return url?.includes('cloudinary.com') || url?.includes('r2.dev') || url?.includes('cdn.emulaince.com') ? url : `/api/image-proxy?url=${encodeURIComponent(url)}`;
        }
        return url;
    };

    return (
        <>
            <style jsx>{`
                * {
                    box-sizing: border-box;
                }
                
                .app-container {
                    padding: 0;
                    overflow-x: hidden;
                    width: 100%;
                }
                
                .main-wrapper {
                    max-width: 1200px;
                    margin: 0 auto;
                    padding: 32px 24px;
                    min-height: 100vh;
                    background: #f9fafb;
                    overflow-x: hidden;
                }
                
                .analytics-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
                    gap: 32px;
                    width: 100%;
                    align-items: start;
                }
                
                .analytics-grid > div {
                    min-width: 0;
                    overflow-x: hidden;
                }
                
                .kpi-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 20px;
                    margin-bottom: 24px;
                    width: 100%;
                }
                
                .engagement-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                    margin-bottom: 24px;
                    width: 100%;
                }
                
                .content-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                    gap: 20px;
                    margin-bottom: 40px;
                    width: 100%;
                }
                
                .header-flex {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    width: 100%;
                }
                
                .platform-toggle {
                    background: white;
                    padding: 4px;
                    border-radius: 10px;
                    border: 1px solid #e5e7eb;
                    display: flex;
                    gap: 4px;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                    flex-wrap: wrap;
                }
                
                .profile-card {
                    background: white;
                    border: 1px solid #e5e7eb;
                    border-radius: 16px;
                    padding: 32px;
                    margin-bottom: 24px;
                    display: flex;
                    align-items: center;
                    gap: 24px;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
                    width: 100%;
                    overflow-wrap: break-word;
                    word-wrap: break-word;
                    min-width: 0;
                }
                
                .profile-card img {
                    flex-shrink: 0;
                }
                
                .profile-card > div {
                    min-width: 0;
                    overflow-wrap: break-word;
                    width: 100%;
                    text-align: left;
                }
                
                /* Card containers */
                .kpi-grid > div,
                .engagement-grid > div,
                .content-grid > div {
                    min-width: 0;
                    max-width: 100%;
                }
                
                /* Desktop (≥1200px) - Keep as is */
                @media (min-width: 1200px) {
                    .analytics-grid {
                        grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
                    }
                }
                
                /* Medium-Large Screens (930px - 999px) */
                @media (max-width: 999px) and (min-width: 930px) {
                    .analytics-grid {
                        grid-template-columns: 1.5fr 1fr;
                        gap: 24px;
                    }
                    
                    .kpi-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .content-grid {
                        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
                    }
                }
                
                /* Tablet & Medium Screens (769px - 929px) - FIX RANGE */
                @media (max-width: 929px) and (min-width: 769px) {
                    .analytics-grid {
                        grid-template-columns: 1.8fr 1fr;
                        gap: 20px;
                    }
                    
                    .kpi-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .engagement-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .content-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .profile-card {
                        flex-direction: column;
                        align-items: flex-start;
                        padding: 20px;
                        gap: 16px;
                    }
                    
                    .profile-card img {
                        align-self: flex-start;
                    }
                    
                    .header-flex {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 16px;
                    }
                    
                    .platform-toggle {
                        width: auto;
                        flex-wrap: wrap;
                    }
                }
                
                /* Small Tablets & Large Mobile (481px - 768px) */
                @media (max-width: 768px) {
                    .main-wrapper {
                        padding: 24px 16px;
                    }
                    
                    .header-flex {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 16px;
                    }
                    
                    .platform-toggle {
                        width: 100%;
                        justify-content: center;
                    }
                    
                    .profile-card {
                        flex-direction: column;
                        align-items: flex-start;
                        padding: 24px;
                    }
                    
                    .profile-card img {
                        align-self: flex-start;
                    }
                    
                    .analytics-grid {
                        grid-template-columns: 1fr;
                        gap: 24px;
                    }
                    
                    .kpi-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .engagement-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .content-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                }
                
                /* Very Small Screens (≤480px) */
                @media (max-width: 480px) {
                    .main-wrapper {
                        padding: 16px 12px;
                    }
                    
                    .header-flex {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 12px;
                    }
                    
                    .platform-toggle {
                        width: 100%;
                        justify-content: flex-start;
                    }
                    
                    .profile-card {
                        padding: 20px;
                        gap: 16px;
                        flex-direction: column;
                        align-items: flex-start;
                    }
                    
                    .profile-card img {
                        align-self: flex-start;
                    }
                    
                    .analytics-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    
                    .kpi-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                    
                    .engagement-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                    
                    .content-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                }
                
                /* Extra Small Screens (≤360px / 344px devices) */
                @media (max-width: 360px) {
                    .main-wrapper {
                        padding: 12px 8px;
                    }
                    
                    .header-flex {
                        flex-direction: column;
                        align-items: stretch;
                        gap: 12px;
                    }
                    
                    .platform-toggle {
                        width: 100%;
                        flex-direction: column;
                        padding: 8px;
                    }
                    
                    .profile-card {
                        padding: 16px;
                        gap: 12px;
                        flex-direction: column;
                        align-items: flex-start;
                    }
                    
                    .profile-card img {
                        align-self: flex-start;
                    }
                    
                    .analytics-grid,
                    .kpi-grid,
                    .engagement-grid,
                    .content-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                }
            `}</style>
            <div className="app-container">
                <div className="main-wrapper">
                {/* Header Section */}
                <div style={{ marginBottom: '32px' }}>
                    <button
                        onClick={() => router.push('/watchlist')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'transparent',
                            border: 'none',
                            color: '#6b7280',
                            fontSize: '14px',
                            cursor: 'pointer',
                            marginBottom: '16px',
                            padding: 0
                        }}
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                        Back to Watchlist
                    </button>

                    <div className="header-flex">
                        <div>
                            <h1 style={{
                                fontSize: '28px',
                                fontWeight: '800',
                                color: '#111827',
                                letterSpacing: '-0.025em',
                                marginBottom: '4px'
                            }}>
                                Competitor Analytics
                            </h1>
                            <p style={{ color: '#6b7280', fontSize: '15px' }}>
                                Deep dive into performance metrics and content strategy.
                            </p>
                        </div>

                        {/* Platform Toggle */}
                        <div className="platform-toggle">
                            <button
                                onClick={refreshData}
                                title="Refresh Data"
                                style={{
                                    padding: '8px 12px',
                                    fontSize: '14px',
                                    color: '#6b7280',
                                    background: 'transparent',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#374151'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7280'; }}
                            >
                                <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`}></i>
                            </button>
                            {['instagram', 'tiktok', 'youtube']
                                .filter(p => {
                                    if (!competitor) return false;
                                    // Always show current platform
                                    if (p === platform) return true;

                                    // Check if we have this creator on other platforms
                                    return allCreators.some(c =>
                                        c.platform === p &&
                                        (
                                            (c.handle && competitor.handle && c.handle.toLowerCase().replace('@', '') === competitor.handle.toLowerCase().replace('@', '')) ||
                                            (c.name && competitor.name && c.name.toLowerCase() === competitor.name.toLowerCase())
                                        )
                                    );
                                })
                                .map(p => (
                                    <button
                                        key={p}
                                        disabled={!competitor}
                                        onClick={() => {
                                            if (!competitor) return;

                                            const linkedCreator = allCreators.find(c =>
                                                c.platform === p &&
                                                (
                                                    (c.handle && competitor.handle && c.handle.toLowerCase().replace('@', '') === competitor.handle.toLowerCase().replace('@', '')) ||
                                                    (c.name && competitor.name && c.name.toLowerCase() === competitor.name.toLowerCase())
                                                )
                                            );

                                            if (linkedCreator) {
                                                router.push(`/competitor-analytics?id=${linkedCreator.id}&platform=${p}`);
                                            }
                                            // FIX: Removed fallback branch that called fetchCompetitorStats(competitor, p)
                                            // with the wrong platform's ID (e.g. YouTube UCxxx sent to Instagram API).
                                            // The .filter() above already ensures this only renders if a linked creator exists.
                                        }}
                                        style={{
                                            padding: '8px 16px',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: platform === p ? 'white' : (!competitor ? '#d1d5db' : '#6b7280'),
                                            background: platform === p ?
                                                (p === 'youtube' ? 'linear-gradient(135deg, #ef4444, #dc2626)' :
                                                    p === 'instagram' ? 'linear-gradient(135deg, #ec4899, #db2777)' :
                                                        '#000000')
                                                : 'transparent',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: !competitor ? 'not-allowed' : 'pointer',
                                            textTransform: 'capitalize',
                                            transition: 'all 0.2s ease',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px'
                                        }}
                                    >
                                        <i className={`fa-brands fa-${p}`}></i>
                                        {p}
                                    </button>
                                ))}
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="analytics-grid">
                        {/* Main Column Skeleton */}
                        <div>
                            {/* Profile Card Skeleton */}
                            <div className="profile-card">
                                <Skeleton variant="circular" width={100} height={100} />
                                <div style={{ flex: 1 }}>
                                    <Skeleton variant="text" width="60%" height={32} style={{ marginBottom: '8px' }} />
                                    <Skeleton variant="text" width="40%" height={20} style={{ marginBottom: '12px' }} />
                                    <Skeleton variant="text" width="100%" height={16} />
                                    <Skeleton variant="text" width="80%" height={16} />
                                </div>
                            </div>

                            {/* KPI Grid Skeleton */}
                            <div className="kpi-grid">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} style={{
                                        background: 'white',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                            <Skeleton variant="rectangular" width={32} height={32} style={{ borderRadius: '8px' }} />
                                            <Skeleton variant="text" width={80} height={16} />
                                        </div>
                                        <Skeleton variant="text" width="60%" height={40} />
                                    </div>
                                ))}
                            </div>

                            {/* Engagement Grid Skeleton */}
                            <div className="engagement-grid">
                                {[1, 2].map((i) => (
                                    <div key={i} style={{
                                        background: 'linear-gradient(135deg, #e5e7eb, #d1d5db)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        position: 'relative',
                                        overflow: 'hidden',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                    }}>
                                        <Skeleton variant="text" width="50%" height={16} style={{ marginBottom: '8px', backgroundColor: 'rgba(255,255,255,0.3)' }} />
                                        <Skeleton variant="text" width="70%" height={40} style={{ marginBottom: '4px', backgroundColor: 'rgba(255,255,255,0.3)' }} />
                                        <Skeleton variant="text" width="40%" height={16} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
                                    </div>
                                ))}
                            </div>

                            {/* Top Performing Content Skeleton */}
                            <Skeleton variant="text" width={240} height={28} style={{ marginBottom: '16px' }} />
                            <div className="content-grid">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                    <div key={i} style={{
                                        background: 'white',
                                        borderRadius: '12px',
                                        border: '1px solid #e5e7eb',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                                    }}>
                                        <Skeleton variant="rectangular" width="100%" height={0} style={{ paddingTop: '56.25%' }} />
                                        <div style={{ padding: '16px' }}>
                                            <Skeleton variant="text" width="100%" height={20} />
                                            <Skeleton variant="text" width="80%" height={20} style={{ marginBottom: '8px' }} />
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Skeleton variant="text" width="40%" height={16} />
                                                <Skeleton variant="text" width="35%" height={16} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Sidebar Skeleton */}
                        <div>
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '16px',
                                padding: '24px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                            }}>
                                {/* Your Watchlists Skeleton */}
                                <Skeleton variant="text" width={140} height={24} style={{ marginBottom: '16px' }} />
                                <Skeleton variant="rectangular" width="100%" height={42} style={{ borderRadius: '8px', marginBottom: '20px' }} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px' }}>
                                            <Skeleton variant="circular" width={32} height={32} />
                                            <div style={{ flex: 1 }}>
                                                <Skeleton variant="text" width="70%" height={16} />
                                                <Skeleton variant="text" width="50%" height={14} />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Details Skeleton */}
                                <Skeleton variant="text" width={80} height={24} style={{ marginBottom: '20px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <Skeleton variant="rectangular" width={40} height={40} style={{ borderRadius: '10px' }} />
                                            <div style={{ flex: 1 }}>
                                                <Skeleton variant="text" width="50%" height={14} />
                                                <Skeleton variant="text" width="70%" height={18} />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #e5e7eb' }}>
                                    <Skeleton variant="rectangular" width="100%" height={44} style={{ borderRadius: '8px' }} />
                                </div>
                            </div>
                        </div>
                    </div>
                ) : error ? (
                    <div style={{
                        textAlign: 'center',
                        padding: '60px',
                        background: 'white',
                        borderRadius: '16px',
                        border: '1px solid #fee2e2',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                    }}>
                        <div style={{
                            width: '64px', height: '64px', background: '#fee2e2', borderRadius: '50%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px',
                            color: '#dc2626', fontSize: '24px'
                        }}>
                            <i className="fa-solid fa-triangle-exclamation"></i>
                        </div>
                        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#991b1b', marginBottom: '8px' }}>
                            Analysis Failed
                        </h3>
                        <p style={{ color: '#b91c1c', marginBottom: '24px' }}>{error}</p>
                        <button
                            onClick={() => window.location.reload()}
                            style={{
                                padding: '10px 24px',
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                color: '#374151',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                            }}
                        >
                            Try Again
                        </button>
                    </div>
                ) : stats && (
                    <div className="analytics-grid">
                        {/* Main Column */}
                        <div>
                            {/* Profile Stats Card */}
                            <div className="profile-card">
                                <img
                                    src={(typeof stats.avatar === 'string' && stats.avatar) ? getProxyUrl(stats.avatar) : `https://ui-avatars.com/api/?name=${encodeURIComponent(stats.displayName)}&background=random&color=fff&size=200`}
                                    alt={stats.displayName}
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                        // Fallback to UI Avatar if image fails
                                        e.target.onerror = null; // Prevent loop
                                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(stats.displayName)}&background=random&color=fff&size=200`;
                                    }}
                                    style={{
                                        width: '100px',
                                        height: '100px',
                                        borderRadius: '50%',
                                        objectFit: 'cover',
                                        border: '4px solid #f9fafb',
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                    }}
                                />
                                <div>
                                    <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        {stats.displayName}
                                        {stats.verified && <i className="fa-solid fa-circle-check" style={{ color: '#7c3aed', fontSize: '18px' }}></i>}
                                    </h2>
                                    <p style={{ color: '#6b7280', fontSize: '15px', marginBottom: '12px' }}>@{stats.username?.replace('@', '') || ''}</p>
                                    <p style={{ fontSize: '15px', color: '#374151', maxWidth: '600px', lineHeight: '1.5' }}>{stats.bio}</p>
                                </div>
                            </div>

                            {/* KPIs Grid */}
                            <div className="kpi-grid">
                                {[
                                    { label: 'Followers', value: stats.followers, icon: 'fa-users' },
                                    { label: platform === 'youtube' ? 'Videos' : 'Posts', value: stats.posts, icon: 'fa-video' },
                                    { label: platform === 'youtube' ? 'Views' : 'Following', value: stats.following || stats.likes || stats.views, icon: platform === 'youtube' ? 'fa-chart-simple' : 'fa-user-plus' }
                                ].map((metric, i) => (
                                    <div key={i} style={{
                                        background: 'white',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                            <div style={{
                                                width: '32px', height: '32px', borderRadius: '8px',
                                                background: 'rgba(109, 40, 217, 0.08)', color: '#7c3aed',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}>
                                                <i className={`fa-solid ${metric.icon}`}></i>
                                            </div>
                                            <span style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                {metric.label}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '32px', fontWeight: '800', color: '#111827', letterSpacing: '-0.025em' }}>
                                            {loading || videosLoading ? (
                                                <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '24px', color: '#d1d5db' }}></i>
                                            ) : (
                                                formatNumber(metric.value)
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Engagement & Posting */}
                            <div className="engagement-grid">
                                {[
                                    {
                                        label: 'Avg. Engagement',
                                        value: videosLoading ? (
                                            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '24px' }}></i>
                                        ) : metrics.engagement === '-' ? '-' : metrics.engagement + '%',
                                        desc: 'Per post',
                                        bg: 'linear-gradient(135deg, #10b981, #059669)',
                                        icon: 'fa-bolt'
                                    },
                                    {
                                        label: 'Post Frequency',
                                        value: videosLoading ? (
                                            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '24px' }}></i>
                                        ) : metrics.frequency + '/week',
                                        desc: 'Last 30 days',
                                        bg: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                                        icon: 'fa-calendar-check'
                                    }
                                ].map((m, i) => (
                                    <div key={i} style={{
                                        background: m.bg,
                                        borderRadius: '16px',
                                        padding: '24px',
                                        color: 'white',
                                        position: 'relative',
                                        overflow: 'hidden',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                    }}>
                                        <div style={{ position: 'relative', zIndex: 1 }}>
                                            <div style={{ fontSize: '13px', fontWeight: '600', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                                                {m.label}
                                            </div>
                                            <div style={{ fontSize: '32px', fontWeight: '800', marginBottom: '4px' }}>{m.value}</div>
                                            <div style={{ fontSize: '13px', opacity: 0.8 }}>{m.desc}</div>
                                        </div>
                                        <i className={`fa-solid ${m.icon}`} style={{
                                            position: 'absolute',
                                            right: '-10px',
                                            bottom: '-10px',
                                            fontSize: '80px',
                                            opacity: 0.1,
                                            transform: 'rotate(-15deg)'
                                        }}></i>
                                    </div>
                                ))}
                            </div>

                            {/* Top Performing Content */}
                            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>
                                🏆 Top Performing Content
                            </h3>

                            {videosLoading ? (
                                <div style={{ padding: '60px', textAlign: 'center' }}>
                                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '32px', color: '#e5e7eb' }}></i>
                                </div>
                            ) : metrics.topVideos.length === 0 ? (
                                <div style={{ padding: '40px', textAlign: 'center', background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                                    <p style={{ color: '#6b7280' }}>No top performing content found.</p>
                                </div>
                            ) : (
                                <div className="content-grid">
                                    {metrics.topVideos.slice(0, 6).map(video => (
                                        <div key={video.id} style={{
                                            background: 'white',
                                            borderRadius: '12px',
                                            border: '1px solid #e5e7eb',
                                            overflow: 'hidden',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                                        }}>
                                            <div style={{ position: 'relative', paddingTop: '56.25%' }}>
                                                <img
                                                    src={(typeof video.thumbnail === 'string' && video.thumbnail) ? getProxyUrl(video.thumbnail) : "https://placehold.co/600x400?text=No+Thumbnail"}
                                                    onError={(e) => {
                                                        console.error('Image load failed:', video.thumbnail);
                                                        e.target.onerror = null;
                                                        e.target.src = "https://placehold.co/600x400?text=Error";
                                                    }}
                                                    alt={video.title}
                                                    referrerPolicy="no-referrer"
                                                    style={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        left: 0,
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover'
                                                    }}
                                                />
                                                <div style={{
                                                    position: 'absolute',
                                                    top: '10px',
                                                    right: '10px',
                                                    background: 'rgba(0,0,0,0.7)',
                                                    color: 'white',
                                                    padding: '4px 8px',
                                                    borderRadius: '4px',
                                                    fontSize: '12px',
                                                    fontWeight: '600'
                                                }}>
                                                    {video.metrics?.multiplier ?? '0'}x Viral
                                                </div>
                                            </div>
                                            <div style={{ padding: '16px' }}>
                                                <h4 style={{
                                                    fontSize: '15px',
                                                    fontWeight: '600',
                                                    color: '#111827',
                                                    marginBottom: '8px',
                                                    display: '-webkit-box',
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: 'vertical',
                                                    overflow: 'hidden',
                                                    height: '42px'
                                                }}>
                                                    {video.title}
                                                </h4>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280', fontSize: '13px' }}>
                                                    <span>{new Date(video.publishedAt).toLocaleDateString()}</span>
                                                    <span>{Number(video.views).toLocaleString()} views</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Recent Blog Posts (New) */}
                            {blogPosts.length > 0 && (
                                <>
                                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>
                                        📰 Recent Blog Posts
                                    </h3>
                                    <div className="content-grid">
                                        {blogPosts.map((post, i) => (
                                            <div key={i} style={{
                                                background: 'white',
                                                borderRadius: '12px',
                                                border: '1px solid #e5e7eb',
                                                padding: '20px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                height: '100%'
                                            }}>
                                                <div style={{ marginBottom: '12px' }}>
                                                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#7c3aed', background: 'rgba(109, 40, 217, 0.08)', padding: '4px 8px', borderRadius: '4px' }}>
                                                        BLOG
                                                    </span>
                                                </div>
                                                <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '8px', flex: 1 }}>
                                                    <a href={post.link} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                                                        {post.title}
                                                    </a>
                                                </h4>
                                                <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                    {post.contentSnippet}
                                                </p>
                                                <a
                                                    href={post.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        color: '#6d28d9',
                                                        fontSize: '13px',
                                                        fontWeight: '600',
                                                        textDecoration: 'none',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    Read Article <i className="fa-solid fa-arrow-up-right-from-square"></i>
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Sidebar Column */}
                        <div>
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '16px',
                                padding: '24px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                                position: 'sticky',
                                top: '0'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>
                                    Your Watchlists
                                </h3>
                                <div className="watchlist-dropdown-container" style={{ marginBottom: '20px', position: 'relative' }}>
                                    <button
                                        onClick={() => setWatchlistDropdownOpen(!watchlistDropdownOpen)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: '8px',
                                            border: watchlistDropdownOpen ? '2px solid #7c3aed' : '1px solid #e5e7eb',
                                            fontSize: '14px',
                                            color: '#374151',
                                            background: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'all 0.2s ease',
                                            fontWeight: '500'
                                        }}
                                    >
                                        <span>{activeWatchlist || 'Select watchlist'}</span>
                                        <i className="fa-solid fa-chevron-down" style={{ fontSize: '12px', transition: 'transform 0.2s', transform: watchlistDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}></i>
                                    </button>
                                    
                                    {watchlistDropdownOpen && (
                                        <div style={{
                                            position: 'absolute',
                                            top: '100%',
                                            left: 0,
                                            right: 0,
                                            marginTop: '4px',
                                            background: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                                            zIndex: 100,
                                            maxHeight: '200px',
                                            overflowY: 'auto'
                                        }}>
                                            {Object.keys(watchlists).map(name => (
                                                <div
                                                    key={name}
                                                    onClick={() => {
                                                        setActiveWatchlist(name);
                                                        setWatchlistDropdownOpen(false);
                                                    }}
                                                    style={{
                                                        padding: '10px 12px',
                                                        fontSize: '14px',
                                                        color: activeWatchlist === name ? '#6d28d9' : '#374151',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s ease',
                                                        background: activeWatchlist === name ? 'rgba(109, 40, 217, 0.15)' : 'transparent',
                                                        fontWeight: activeWatchlist === name ? '600' : '400'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        if (activeWatchlist !== name) {
                                                            e.currentTarget.style.background = 'rgba(109, 40, 217, 0.08)';
                                                            e.currentTarget.style.color = '#6d28d9';
                                                        }
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        if (activeWatchlist !== name) {
                                                            e.currentTarget.style.background = 'transparent';
                                                            e.currentTarget.style.color = '#374151';
                                                        }
                                                    }}
                                                >
                                                    {name}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {activeWatchlist && watchlists[activeWatchlist] && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
                                        {watchlists[activeWatchlist].map(c => (
                                            <div
                                                key={c.id}
                                                onClick={() => router.push(`/competitor-analytics?id=${c.id}&platform=${c.platform}`)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                    padding: '8px',
                                                    borderRadius: '8px',
                                                    cursor: 'pointer',
                                                    background: String(c.id) === String(id) ? 'rgba(109, 40, 217, 0.08)' : 'transparent',
                                                    border: String(c.id) === String(id) ? '1px solid #e9d5ff' : '1px solid transparent',
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                <img
                                                    src={c.avatar}
                                                    alt={c.name}
                                                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                                                />
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                                                    <div style={{ fontSize: '11px', color: '#6b7280' }}>@{c.handle?.replace('@', '') || ''}</div>
                                                </div>
                                                <i className={`fa-brands fa-${c.platform}`} style={{ fontSize: '12px', color: '#9ca3af' }}></i>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '20px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }}>
                                    Details
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                    {[
                                        { label: 'Country', value: stats.raw?.country || 'Global', icon: 'fa-earth-americas' },
                                        { label: 'Joined', value: stats.raw?.joinedDateText?.replace('Joined ', '') || 'N/A', icon: 'fa-calendar-days' },
                                        { label: 'Avg. Views', value: formatNumber(metrics.topVideos.reduce((acc, v) => acc + (v.views || 0), 0) / (metrics.topVideos.length || 1)), icon: 'fa-eye' }
                                    ].map((item, i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '40px', height: '40px', borderRadius: '10px',
                                                background: '#f3f4f6', color: '#4b5563',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}>
                                                <i className={`fa-solid ${item.icon}`}></i>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>{item.label}</div>
                                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{item.value}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #e5e7eb' }}>
                                    <button
                                        onClick={() => window.open(`https://${platform}.com/${platform === 'youtube' ? 'channel/' + id : stats.username}`, '_blank')}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            background: '#111827',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            fontWeight: '600',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        View on {platform.charAt(0).toUpperCase() + platform.slice(1)}
                                        <i className="fa-solid fa-external-link" style={{ fontSize: '12px' }}></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
        </>
    );
}

export default function CompetitorAnalyticsPage() {
    return (
        <Layout currentView="watchlist">
            <Suspense fallback={<div>Loading...</div>}>
                <CompetitorAnalyticsContent />
            </Suspense>
        </Layout>
    );
}
