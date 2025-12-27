'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';

const MOCK_ANALYTICS = {
    overview: {
        followers: 125430,
        followersGrowth: 12.5,
        views: 892000,
        viewsGrowth: 24.3,
        engagement: '8.4%',
        engagementGrowth: 1.2,
        posts: 47,
        postsGrowth: 8
    },
    growth: [
        { date: 'Mon', value: 4000 },
        { date: 'Tue', value: 3500 },
        { date: 'Wed', value: 5200 },
        { date: 'Thu', value: 8900 },
        { date: 'Fri', value: 12400 },
        { date: 'Sat', value: 9800 },
        { date: 'Sun', value: 15600 }
    ],
    platformBreakdown: [
        { platform: 'YouTube', followers: 52000, percentage: 41, color: '#dc2626' },
        { platform: 'Instagram', followers: 43200, percentage: 34, color: '#db2777' },
        { platform: 'TikTok', followers: 30230, percentage: 25, color: '#000000' }
    ],
    topContent: [
        { id: 1, title: 'AI Tools You Need in 2025', views: '452K', likes: '32K', platform: 'tiktok', thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=100&q=80' },
        { id: 2, title: 'My Coding Setup Tour', views: '128K', likes: '15K', platform: 'youtube', thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=100&q=80' },
        { id: 3, title: 'Day in the life of a Dev', views: '89K', likes: '8K', platform: 'instagram', thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=100&q=80' },
        { id: 4, title: 'React vs Vue in 2025', views: '67K', likes: '5.2K', platform: 'youtube', thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=100&q=80' }
    ],
    bestTimes: [
        { day: 'Mon', hour: '6 PM', engagement: '12.3%' },
        { day: 'Wed', hour: '8 PM', engagement: '14.1%' },
        { day: 'Sat', hour: '2 PM', engagement: '16.8%' }
    ]
};

export default function MySocialPage() {
    const router = useRouter();
    const [connections, setConnections] = useState({
        youtube: false,
        instagram: false,
        tiktok: false
    });
    const [loadingPlatform, setLoadingPlatform] = useState(null);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [showHandleModal, setShowHandleModal] = useState(false);
    const [currentPlatform, setCurrentPlatform] = useState(null);
    const [handleInput, setHandleInput] = useState('');
    const [realStats, setRealStats] = useState({});
    const [statsHistory, setStatsHistory] = useState([]);
    const [refreshing, setRefreshing] = useState(false);
    const [dateRange, setDateRange] = useState(30); // days

    useEffect(() => {
        const saved = Storage.get('sa_connections', { youtube: false, instagram: false, tiktok: false });
        const stats = Storage.get('sa_real_stats', {});
        const history = Storage.get('sa_stats_history', []);
        setConnections(saved);
        setRealStats(stats);
        setStatsHistory(history);
        if (Object.values(saved).some(Boolean)) {
            setShowAnalytics(true);
        }
    }, []);

    const toggleConnection = (platform) => {
        if (connections[platform]) {
            if (!confirm(`Disconnect your ${platform} account?`)) return;
            const updated = { ...connections, [platform]: false };
            const updatedStats = { ...realStats };
            delete updatedStats[platform];

            setConnections(updated);
            setRealStats(updatedStats);
            Storage.set('sa_connections', updated);
            Storage.set('sa_real_stats', updatedStats);

            if (!Object.values(updated).some(Boolean)) setShowAnalytics(false);
        } else {
            // Show handle input modal
            setCurrentPlatform(platform);
            setHandleInput('');
            setShowHandleModal(true);
        }
    };

    const handleFetchStats = async () => {
        if (!handleInput.trim()) {
            alert('Please enter your username/handle');
            return;
        }

        console.log('🚀 [Frontend] Starting fetch for:', { platform: currentPlatform, input: handleInput });

        setLoadingPlatform(currentPlatform);
        setShowHandleModal(false);

        try {
            const fetchUrl = `/api/social-stats?handle=${encodeURIComponent(handleInput)}&platform=${currentPlatform}`;
            console.log('🌐 [Frontend] Fetching from:', fetchUrl);

            const response = await fetch(fetchUrl);
            console.log('📡 [Frontend] Response status:', response.status);
            console.log('📡 [Frontend] Response ok:', response.ok);

            const data = await response.json();
            console.log('📦 [Frontend] Response data:', data);

            if (data.success) {
                console.log('✅ [Frontend] Success! Stats:', data.stats);
                const updated = { ...connections, [currentPlatform]: true };
                const updatedStats = { ...realStats, [currentPlatform]: data.stats };

                setConnections(updated);
                setRealStats(updatedStats);
                Storage.set('sa_connections', updated);
                Storage.set('sa_real_stats', updatedStats);

                // Add initial snapshot to history
                const snapshot = {
                    timestamp: new Date().toISOString(),
                    stats: updatedStats
                };
                const updatedHistory = [...statsHistory, snapshot];
                setStatsHistory(updatedHistory);
                Storage.set('sa_stats_history', updatedHistory);

                setShowAnalytics(true);
                alert(`✅ Successfully connected ${currentPlatform}!`);
            } else {
                console.error('❌ [Frontend] API returned error:', data.error);
                alert(`Failed to fetch stats: ${data.error}`);
            }
        } catch (error) {
            console.error('💥 [Frontend] Fetch error:', error);
            console.error('💥 [Frontend] Error details:', {
                message: error.message,
                stack: error.stack
            });
            alert('Error fetching stats. Please try again.');
        } finally {
            setLoadingPlatform(null);
            setCurrentPlatform(null);
        }
    };

    const refreshStats = async () => {
        const connectedPlatforms = Object.entries(connections).filter(([_, connected]) => connected).map(([platform]) => platform);

        if (connectedPlatforms.length === 0) {
            alert('No platforms connected. Please connect at least one platform first.');
            return;
        }

        setRefreshing(true);
        const newStats = { ...realStats };
        let successCount = 0;

        for (const platform of connectedPlatforms) {
            try {
                const currentHandle = realStats[platform]?.username || realStats[platform]?.handle;
                if (!currentHandle) continue;

                const response = await fetch(`/api/social-stats?handle=${encodeURIComponent(currentHandle)}&platform=${platform}`);
                const data = await response.json();

                if (data.success) {
                    newStats[platform] = data.stats;
                    successCount++;
                }
            } catch (error) {
                console.error(`Error refreshing ${platform}:`, error);
            }
        }

        if (successCount > 0) {
            // Save current stats
            setRealStats(newStats);
            Storage.set('sa_real_stats', newStats);

            // Add to history with timestamp
            const snapshot = {
                timestamp: new Date().toISOString(),
                stats: newStats
            };

            const updatedHistory = [...statsHistory, snapshot];
            setStatsHistory(updatedHistory);
            Storage.set('sa_stats_history', updatedHistory);

            alert(`✅ Refreshed stats for ${successCount} platform(s)!`);
        } else {
            alert('Failed to refresh stats. Please try again.');
        }

        setRefreshing(false);
    };

    const handleNavigation = (view) => {
        router.push(`/?view=${view}`);
    };

    const platforms = [
        { id: 'instagram', name: 'Instagram', icon: 'fa-instagram', color: '#db2777' },
        { id: 'tiktok', name: 'TikTok', icon: 'fa-tiktok', color: '#000000' },
        { id: 'youtube', name: 'YouTube', icon: 'fa-youtube', color: '#dc2626' },
    ];

    // Calculate aggregated stats from connected accounts
    const getAggregatedStats = () => {
        const stats = {
            totalFollowers: 0,
            totalPosts: 0,
            totalLikes: 0,
            totalViews: 0,
            platforms: []
        };

        Object.entries(realStats).forEach(([platform, data]) => {
            if (data) {
                stats.totalFollowers += data.followers || 0;
                stats.totalPosts += data.posts || 0;
                stats.totalLikes += data.likes || 0;
                stats.totalViews += data.views || 0;
                stats.platforms.push({
                    platform: platform.charAt(0).toUpperCase() + platform.slice(1),
                    followers: data.followers || 0,
                    posts: data.posts || 0,
                    color: platforms.find(p => p.id === platform)?.color || '#6b7280'
                });
            }
        });

        // Calculate percentages for platform breakdown
        if (stats.totalFollowers > 0) {
            stats.platforms = stats.platforms.map(p => ({
                ...p,
                percentage: Math.round((p.followers / stats.totalFollowers) * 100)
            }));
        }

        return stats;
    };

    const aggregatedStats = getAggregatedStats();

    // Process historical data for growth chart
    const getGrowthData = () => {
        if (statsHistory.length === 0) {
            // Return empty or placeholder data if no history
            return [];
        }

        // Filter by date range
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - dateRange);

        const filteredHistory = statsHistory.filter(snapshot => {
            const snapshotDate = new Date(snapshot.timestamp);
            return snapshotDate >= cutoffDate;
        });

        // Transform to chart data (total followers over time)
        return filteredHistory.map(snapshot => {
            const totalFollowers = Object.values(snapshot.stats).reduce((sum, platformStats) => {
                return sum + (platformStats?.followers || 0);
            }, 0);

            const date = new Date(snapshot.timestamp);
            return {
                date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                value: totalFollowers,
                timestamp: snapshot.timestamp
            };
        });
    };

    const growthData = getGrowthData();

    // Calculate growth percentage from historical data
    const calculateGrowth = (metric) => {
        if (statsHistory.length < 2) return 0;

        const latest = statsHistory[statsHistory.length - 1];
        const previous = statsHistory[statsHistory.length - 2];

        const latestValue = Object.values(latest.stats).reduce((sum, s) => sum + (s?.[metric] || 0), 0);
        const previousValue = Object.values(previous.stats).reduce((sum, s) => sum + (s?.[metric] || 0), 0);

        if (previousValue === 0) return 0;
        return ((latestValue - previousValue) / previousValue * 100).toFixed(1);
    };

    const GrowthChart = ({ data }) => {
        if (!data || data.length === 0) return null;

        const max = Math.max(...data.map(d => d.value), 1); // Use 1 as minimum to avoid div by zero
        const points = data.map((d, i) => {
            const x = data.length > 1 ? (i / (data.length - 1)) * 100 : 50;
            const y = 100 - (d.value / max) * 80;
            return `${x},${y}`;
        }).join(' ');

        return (
            <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="gradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                    </linearGradient>
                </defs>
                {data.length > 1 && <path d={`M0,100 ${points} 100,100`} fill="url(#gradient)" />}
                {data.length > 1 && <polyline points={points} fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                {data.map((d, i) => {
                    const x = data.length > 1 ? (i / (data.length - 1)) * 100 : 50;
                    const y = 100 - (d.value / max) * 80;
                    return <circle key={i} cx={x} cy={y} r="2" fill="white" stroke="#2563eb" strokeWidth="2" />
                })}
            </svg>
        );
    };

    return (
        <Layout currentView="my-social" onNavigate={handleNavigation}>
            <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{ marginBottom: '40px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>
                            Connected Accounts
                        </h1>
                        {showAnalytics && (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: '#d1fae5',
                                color: '#065f46',
                                padding: '8px 16px',
                                borderRadius: '20px',
                                fontSize: '13px',
                                fontWeight: '600'
                            }}>
                                <div style={{
                                    width: '8px',
                                    height: '8px',
                                    background: '#10b981',
                                    borderRadius: '50%',
                                    animation: 'pulse 2s infinite'
                                }}></div>
                                Live Data Sync Active
                            </div>
                        )}
                    </div>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        Manage connections and view your cross-platform content performance.
                    </p>
                </div>

                {/* Connection Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '48px' }}>
                    {platforms.map(p => (
                        <div
                            key={p.id}
                            style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px',
                                position: 'relative',
                                overflow: 'hidden'
                            }}
                        >
                            <div style={{ position: 'relative', zIndex: 1 }}>
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '12px',
                                    background: '#f9fafb',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: '16px'
                                }}>
                                    <i className={`fa-brands ${p.icon}`} style={{ fontSize: '24px', color: p.color }}></i>
                                </div>
                                <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                                    {p.name}
                                </h3>
                                <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '20px' }}>
                                    {connections[p.id] ? (
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', fontWeight: '600' }}>
                                            <i className="fa-solid fa-circle-check"></i>
                                            Connected
                                        </span>
                                    ) : 'Not connected'}
                                </p>
                                {connections[p.id] && realStats[p.id] ? (
                                    <div style={{ marginTop: 'auto' }}>
                                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                                            {realStats[p.id].followers?.toLocaleString()}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            Followers
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => toggleConnection(p.id)}
                                        disabled={loadingPlatform !== null}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            borderRadius: '8px',
                                            border: 'none',
                                            cursor: loadingPlatform ? 'not-allowed' : 'pointer',
                                            background: '#111827',
                                            color: 'white',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        {loadingPlatform === p.id ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-plus"></i>}
                                        {loadingPlatform === p.id ? 'Connecting...' : 'Connect'}
                                    </button>
                                )}
                            </div>
                            {connections[p.id] && (
                                <button
                                    onClick={() => toggleConnection(p.id)}
                                    style={{
                                        position: 'absolute',
                                        top: '12px',
                                        right: '12px',
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        border: 'none',
                                        background: '#fef2f2',
                                        color: '#ef4444',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '14px'
                                    }}
                                    title="Disconnect"
                                >
                                    <i className="fa-solid fa-link-slash"></i>
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {/* Analytics Dashboard */}
                {showAnalytics ? (
                    <div>
                        {/* Overview Stats */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                            <StatCard
                                label="Total Audience"
                                value={aggregatedStats.totalFollowers.toLocaleString()}
                                growth={calculateGrowth('followers')}
                                icon="fa-users"
                            />
                            <StatCard
                                label="Total Likes"
                                value={aggregatedStats.totalLikes.toLocaleString()}
                                growth={calculateGrowth('likes')}
                                icon="fa-heart"
                            />
                            <StatCard
                                label="Total Views"
                                value={aggregatedStats.totalViews.toLocaleString()}
                                growth={calculateGrowth('views')}
                                icon="fa-eye"
                            />
                            <StatCard
                                label="Total Posts"
                                value={aggregatedStats.totalPosts.toLocaleString()}
                                growth={calculateGrowth('posts')}
                                icon="fa-image"
                            />
                        </div>

                        {/* Charts Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '32px' }}>
                            {/* Growth Chart */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827' }}>Growth Trajectory</h3>
                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <select
                                            value={dateRange}
                                            onChange={(e) => setDateRange(Number(e.target.value))}
                                            style={{
                                                fontSize: '13px',
                                                padding: '6px 12px',
                                                borderRadius: '6px',
                                                border: '1px solid #e5e7eb',
                                                background: 'white',
                                                color: '#6b7280'
                                            }}
                                        >
                                            <option value={7}>Last 7 Days</option>
                                            <option value={30}>Last 30 Days</option>
                                            <option value={90}>Last 90 Days</option>
                                        </select>
                                        <button
                                            onClick={refreshStats}
                                            disabled={refreshing}
                                            style={{
                                                padding: '6px 12px',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                color: 'white',
                                                background: refreshing ? '#9ca3af' : '#2563eb',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: refreshing ? 'not-allowed' : 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <i className={`fa-solid ${refreshing ? 'fa-circle-notch fa-spin' : 'fa-rotate-right'}`}></i>
                                            {refreshing ? 'Refreshing...' : 'Refresh'}
                                        </button>
                                    </div>
                                </div>
                                <div style={{ height: '280px', marginBottom: '16px' }}>
                                    {growthData.length > 0 ? (
                                        <GrowthChart data={growthData} />
                                    ) : (
                                        <div style={{
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#9ca3af',
                                            textAlign: 'center'
                                        }}>
                                            <i className="fa-solid fa-chart-line" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}></i>
                                            <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>No historical data yet</p>
                                            <p style={{ fontSize: '13px' }}>Click "Refresh" to start tracking your growth</p>
                                        </div>
                                    )}
                                </div>
                                {growthData.length > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af' }}>
                                        {growthData.map((d, i) => (
                                            i % Math.ceil(growthData.length / 7) === 0 && <span key={i}>{d.date}</span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Platform Breakdown */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '24px' }}>
                                    Platform Breakdown
                                </h3>
                                {aggregatedStats.platforms.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                        {aggregatedStats.platforms.map(p => (
                                            <div key={p.platform}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                                    <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>{p.platform}</span>
                                                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{p.followers.toLocaleString()}</span>
                                                </div>
                                                <div style={{ width: '100%', height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                                                    <div style={{
                                                        width: `${p.percentage}%`,
                                                        height: '100%',
                                                        background: p.color,
                                                        transition: 'width 0.5s ease'
                                                    }}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '24px', color: '#6b7280' }}>
                                        <i className="fa-solid fa-chart-pie" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.3 }}></i>
                                        <p style={{ fontSize: '14px' }}>Connect platforms to see breakdown</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Bottom Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                            {/* Top Content */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                                    Top Performing Content
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {MOCK_ANALYTICS.topContent.map(content => (
                                        <div
                                            key={content.id}
                                            style={{
                                                display: 'flex',
                                                gap: '12px',
                                                alignItems: 'center',
                                                padding: '8px',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                transition: 'background 0.15s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                        >
                                            <div style={{ position: 'relative', width: '56px', height: '56px', flexShrink: 0 }}>
                                                <img
                                                    src={content.thumbnail}
                                                    alt=""
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
                                                />
                                                <div style={{
                                                    position: 'absolute',
                                                    bottom: '-4px',
                                                    right: '-4px',
                                                    width: '20px',
                                                    height: '20px',
                                                    borderRadius: '50%',
                                                    background: content.platform === 'youtube' ? '#dc2626' : content.platform === 'tiktok' ? '#000' : '#db2777',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    border: '2px solid white'
                                                }}>
                                                    <i className={`fa-brands fa-${content.platform}`} style={{ fontSize: '10px', color: 'white' }}></i>
                                                </div>
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <h4 style={{ fontSize: '14px', fontWeight: '500', color: '#111827', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {content.title}
                                                </h4>
                                                <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#6b7280' }}>
                                                    <span><i className="fa-regular fa-eye" style={{ marginRight: '4px' }}></i>{content.views}</span>
                                                    <span><i className="fa-regular fa-heart" style={{ marginRight: '4px' }}></i>{content.likes}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Best Times to Post */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                                    Best Times to Post
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {MOCK_ANALYTICS.bestTimes.map((time, i) => (
                                        <div
                                            key={i}
                                            style={{
                                                padding: '16px',
                                                background: '#f9fafb',
                                                borderRadius: '8px',
                                                border: '1px solid #f3f4f6'
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{time.day}</span>
                                                <span style={{ fontSize: '14px', fontWeight: '600', color: '#2563eb' }}>{time.engagement}</span>
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                                <i className="fa-regular fa-clock" style={{ marginRight: '6px' }}></i>
                                                Peak engagement at {time.hour}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <p style={{ marginTop: '16px', fontSize: '12px', color: '#6b7280', lineHeight: '1.5' }}>
                                    <i className="fa-solid fa-lightbulb" style={{ marginRight: '6px', color: '#f59e0b' }}></i>
                                    Schedule posts during these windows for maximum reach
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{
                        textAlign: 'center',
                        padding: '80px 40px',
                        background: '#f9fafb',
                        borderRadius: '12px',
                        border: '2px dashed #e5e7eb'
                    }}>
                        <div style={{
                            width: '64px',
                            height: '64px',
                            background: '#f3f4f6',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 16px'
                        }}>
                            <i className="fa-solid fa-chart-simple" style={{ fontSize: '28px', color: '#9ca3af' }}></i>
                        </div>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                            Connect accounts to view analytics
                        </h3>
                        <p style={{ fontSize: '14px', color: '#6b7280', maxWidth: '400px', margin: '0 auto' }}>
                            Link at least one social media account to unlock aggregate performance tracking and AI insights.
                        </p>
                    </div>
                )}
            </div>

            {/* Handle Input Modal */}
            {
                showHandleModal && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '20px'
                    }}>
                        <div style={{
                            background: 'white',
                            borderRadius: '12px',
                            maxWidth: '500px',
                            width: '100%',
                            padding: '24px'
                        }}>
                            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                                Connect {currentPlatform?.charAt(0).toUpperCase() + currentPlatform?.slice(1)}
                            </h3>
                            <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '20px' }}>
                                Enter your {currentPlatform} username/handle to fetch your analytics
                            </p>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Username/Handle
                                </label>
                                <input
                                    type="text"
                                    value={handleInput}
                                    onChange={(e) => setHandleInput(e.target.value)}
                                    placeholder={currentPlatform === 'instagram' ? 'e.g., cristiano' : 'e.g., khaby.lame'}
                                    onKeyPress={(e) => e.key === 'Enter' && handleFetchStats()}
                                    autoFocus
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none'
                                    }}
                                />
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '6px' }}>
                                    💡 Enter just the username (without @ or URL)
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    onClick={() => setShowHandleModal(false)}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        background: 'white',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleFetchStats}
                                    disabled={!handleInput.trim()}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: 'white',
                                        background: handleInput.trim() ? '#2563eb' : '#9ca3af',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: handleInput.trim() ? 'pointer' : 'not-allowed'
                                    }}
                                >
                                    <i className="fa-solid fa-link" style={{ marginRight: '6px' }}></i>
                                    Connect
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            <style jsx>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.5; }
                }
            `}</style>
        </Layout>
    );
}

function StatCard({ label, value, growth, icon }) {
    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '20px',
            transition: 'transform 0.2s, box-shadow 0.2s',
            cursor: 'default'
        }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <p style={{ fontSize: '13px', fontWeight: '500', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {label}
                </p>
                <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: '#eff6ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <i className={`fa-solid ${icon}`} style={{ fontSize: '16px', color: '#2563eb' }}></i>
                </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px' }}>
                <span style={{ fontSize: '28px', fontWeight: '700', color: '#111827' }}>{value}</span>
                <span style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: growth > 0 ? '#10b981' : growth < 0 ? '#ef4444' : '#6b7280',
                    marginBottom: '4px'
                }}>
                    {growth !== 0 && <i className={`fa-solid fa-arrow-${growth > 0 ? 'up' : 'down'}`} style={{ marginRight: '4px' }}></i>}
                    {growth === 0 || growth === "0" ? '—' : `${Math.abs(growth)}%`}
                </span>
            </div>
        </div>
    );
}
