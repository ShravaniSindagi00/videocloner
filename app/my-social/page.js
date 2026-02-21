'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

// Platform color mapping
const PLATFORM_COLORS = {
    youtube: '#dc2626',
    tiktok: '#000000',
    instagram: '#db2777'
};

// Date range options for the chart filter
const DATE_RANGES = [
    { value: 7, label: 'Last 7 Days' },
    { value: 30, label: 'Last 30 Days' },
    { value: 60, label: 'Last 60 Days' },
    { value: 90, label: 'Last 90 Days' },
    { value: 180, label: '6 Months' },
    { value: 365, label: '1 Year' },
    { value: 730, label: '2 Years' },
    { value: 1825, label: '5 Years' },
    { value: 0, label: 'All Time' }
];

// Real stats are loaded from localStorage via sa_real_stats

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
    const [selectedPlatforms, setSelectedPlatforms] = useState(['youtube', 'tiktok', 'instagram']); // Platform filter

    useEffect(() => {
        // Load data from localStorage
        const loadData = () => {
            const saved = Storage.get('sa_connections', { youtube: false, instagram: false, tiktok: false });
            const stats = Storage.get('sa_real_stats', {});
            const history = Storage.get('sa_stats_history', []);
            setConnections(saved);
            setRealStats(stats);
            setStatsHistory(history);
            if (Object.values(saved).some(Boolean)) {
                setShowAnalytics(true);
            }
        };

        // Initial load
        loadData();

        // Reload when page becomes visible (user navigates back)
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                loadData();
            }
        };

        // Reload when window gains focus
        const handleFocus = () => {
            loadData();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
        };
    }, []);

    const toggleConnection = (platform) => {
        if (connections[platform]) {
            toast(`Disconnect your ${platform} account?`, {
                description: `Are you sure you want to disconnect your ${platform} account? This will stop tracking your performance for ${platform}.`,
                action: {
                    label: 'Disconnect',
                    onClick: () => executeDisconnect(platform)
                }
            });
        } else {
            // Show handle input modal
            setCurrentPlatform(platform);
            setHandleInput('');
            setShowHandleModal(true);
        }
    };

    const executeDisconnect = (platform) => {
        const updated = { ...connections, [platform]: false };
        const updatedStats = { ...realStats };
        delete updatedStats[platform];

        setConnections(updated);
        setRealStats(updatedStats);
        Storage.set('sa_connections', updated);
        Storage.set('sa_real_stats', updatedStats);

        if (!Object.values(updated).some(Boolean)) setShowAnalytics(false);
        toast.success(`Disconnected ${platform} account`);
    };

    const handleFetchStats = async () => {
        if (!handleInput.trim()) {
            toast.warning('Please enter your username/handle');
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
                toast.success(`Successfully connected ${currentPlatform}!`);
            } else {
                console.error('❌ [Frontend] API returned error:', data.error);
                toast.error(`Failed to fetch stats: ${data.error}`);
            }
        } catch (error) {
            console.error('💥 [Frontend] Fetch error:', error);
            console.error('💥 [Frontend] Error details:', {
                message: error.message,
                stack: error.stack
            });
            toast.error('Error fetching stats. Please try again.');
        } finally {
            setLoadingPlatform(null);
            setCurrentPlatform(null);
        }
    };

    const refreshStats = async () => {
        const connectedPlatforms = Object.entries(connections).filter(([_, connected]) => connected).map(([platform]) => platform);

        if (connectedPlatforms.length === 0) {
            toast.warning('No platforms connected. Please connect at least one platform first.');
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

            toast.success(`Refreshed stats for ${successCount} platform(s)!`);
        } else {
            toast.error('Failed to refresh stats. Please try again.');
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
            // Only count platforms that are currently connected
            if (data && connections[platform]) {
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

    // Toggle platform in filter
    const togglePlatformFilter = (platform) => {
        setSelectedPlatforms(prev => {
            if (prev.includes(platform)) {
                // Don't allow deselecting all platforms
                if (prev.length === 1) return prev;
                return prev.filter(p => p !== platform);
            }
            return [...prev, platform];
        });
    };

    // Get filtered growth data by platform
    const getFilteredGrowthData = () => {
        if (statsHistory.length === 0) return [];

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - dateRange);

        const filteredHistory = statsHistory.filter(snapshot => {
            const snapshotDate = new Date(snapshot.timestamp);
            return snapshotDate >= cutoffDate;
        });

        return filteredHistory.map(snapshot => {
            const data = { timestamp: snapshot.timestamp };
            let total = 0;

            selectedPlatforms.forEach(platform => {
                const followers = snapshot.stats[platform]?.followers || 0;
                data[platform] = followers;
                total += followers;
            });

            data.total = total;
            data.date = new Date(snapshot.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return data;
        });
    };

    // Custom tooltip for the chart
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div style={{
                    background: 'white',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    border: '1px solid #e5e7eb'
                }}>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>{label}</p>
                    {payload.map((entry, index) => (
                        <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: entry.color }} />
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>{entry.name}:</span>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#111827' }}>
                                {entry.value?.toLocaleString()}
                            </span>
                        </div>
                    ))}
                </div>
            );
        }
        return null;
    };

    // Generate chart data with per-platform lines
    const { chartData, isSimulated } = useMemo(() => {
        const now = new Date();
        const connectedPlatforms = selectedPlatforms.filter(p => realStats[p] && connections[p]);

        if (connectedPlatforms.length === 0) {
            return { chartData: [], isSimulated: false };
        }

        // If we have any historical data, use it
        if (statsHistory.length > 0) {
            let filteredHistory = statsHistory;

            // Apply date range filter (0 = all time)
            if (dateRange > 0) {
                const cutoffDate = new Date();
                cutoffDate.setDate(cutoffDate.getDate() - dateRange);
                filteredHistory = statsHistory.filter(s => new Date(s.timestamp) >= cutoffDate);
            }

            const historicalData = filteredHistory.map(snapshot => {
                const snapshotDate = new Date(snapshot.timestamp);
                const data = {
                    date: snapshotDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    fullDate: snapshotDate.toISOString()
                };

                connectedPlatforms.forEach(platform => {
                    data[platform] = snapshot.stats[platform]?.followers || 0;
                });

                return data;
            });

            // Add current stats as the latest point if enough time has passed
            const latestSnapshot = statsHistory[statsHistory.length - 1];
            const timeSinceLastSnapshot = Date.now() - new Date(latestSnapshot.timestamp).getTime();
            const oneHour = 60 * 60 * 1000;

            if (timeSinceLastSnapshot > oneHour) {
                const currentData = {
                    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    fullDate: new Date().toISOString()
                };

                connectedPlatforms.forEach(platform => {
                    currentData[platform] = realStats[platform]?.followers || 0;
                });

                historicalData.push(currentData);
            }

            return { chartData: historicalData, isSimulated: false };
        }

        // Generate simulated historical data based on current stats
        const numPoints = calculateDataPoints(dateRange);
        const dataPoints = [];

        for (let i = 0; i < numPoints; i++) {
            const daysBack = dateRange === 0 ? 365 : dateRange;
            const pointDate = new Date(now);
            pointDate.setDate(pointDate.getDate() - Math.floor((daysBack / numPoints) * (numPoints - 1 - i)));

            // Progressive growth factor (older = fewer followers)
            const progress = i / (numPoints - 1); // 0 to 1
            const growthFactor = 0.3 + (0.7 * Math.pow(progress, 1.5)); // Starts at 30%, ends at 100%

            const data = {
                date: formatDateLabel(pointDate, dateRange),
                fullDate: pointDate.toISOString()
            };

            connectedPlatforms.forEach(platform => {
                const currentFollowers = realStats[platform]?.followers || 0;
                data[platform] = Math.floor(currentFollowers * growthFactor);
            });

            dataPoints.push(data);
        }

        return { chartData: dataPoints, isSimulated: true };
    }, [statsHistory, dateRange, selectedPlatforms, realStats, connections]);

    // Calculate number of data points based on date range
    const calculateDataPoints = (days) => {
        if (days === 0 || days >= 1825) return 12; // All time / 5 years: yearly points
        if (days >= 730) return 10; // 2 years: quarterly
        if (days >= 365) return 12; // 1 year: monthly
        if (days >= 180) return 12; // 6 months: bi-weekly
        if (days >= 90) return 12; // 90 days: weekly
        if (days >= 60) return 10; // 60 days: every 6 days
        if (days >= 30) return 10; // 30 days: every 3 days
        return 7; // 7 days: daily
    };

    // Format date labels based on the range
    const formatDateLabel = (date, range) => {
        if (range >= 365) {
            return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        }
        if (range >= 30) {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
        return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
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
                            {/* Reach Overview Chart */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div>
                                            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>Reach Overview</h3>
                                            <p style={{ fontSize: '13px', color: '#6b7280' }}>Cross-platform follower growth</p>
                                        </div>
                                        {isSimulated && (
                                            <div style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                background: '#fef3c7',
                                                color: '#92400e',
                                                padding: '4px 12px',
                                                borderRadius: '12px',
                                                fontSize: '11px',
                                                fontWeight: '600',
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em'
                                            }}>
                                                <i className="fa-solid fa-triangle-exclamation"></i>
                                                Simulated Data
                                            </div>
                                        )}
                                    </div>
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
                                            {DATE_RANGES.map(range => (
                                                <option key={range.value} value={range.value}>{range.label}</option>
                                            ))}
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
                                <div style={{ height: '280px' }}>
                                    {chartData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                                                <XAxis
                                                    dataKey="date"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fontSize: 12, fill: '#9ca3af' }}
                                                />
                                                <YAxis
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fontSize: 12, fill: '#9ca3af' }}
                                                    tickFormatter={(value) => {
                                                        if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                                                        if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                                                        return value;
                                                    }}
                                                />
                                                <Tooltip content={<CustomTooltip />} />
                                                {selectedPlatforms.includes('youtube') && realStats.youtube && (
                                                    <Line
                                                        type="monotone"
                                                        dataKey="youtube"
                                                        name="YouTube"
                                                        stroke={PLATFORM_COLORS.youtube}
                                                        strokeWidth={2}
                                                        dot={{ fill: PLATFORM_COLORS.youtube, strokeWidth: 2, r: 4 }}
                                                        activeDot={{ r: 6, strokeWidth: 0 }}
                                                    />
                                                )}
                                                {selectedPlatforms.includes('tiktok') && realStats.tiktok && (
                                                    <Line
                                                        type="monotone"
                                                        dataKey="tiktok"
                                                        name="TikTok"
                                                        stroke={PLATFORM_COLORS.tiktok}
                                                        strokeWidth={2}
                                                        dot={{ fill: PLATFORM_COLORS.tiktok, strokeWidth: 2, r: 4 }}
                                                        activeDot={{ r: 6, strokeWidth: 0 }}
                                                    />
                                                )}
                                                {selectedPlatforms.includes('instagram') && realStats.instagram && (
                                                    <Line
                                                        type="monotone"
                                                        dataKey="instagram"
                                                        name="Instagram"
                                                        stroke={PLATFORM_COLORS.instagram}
                                                        strokeWidth={2}
                                                        dot={{ fill: PLATFORM_COLORS.instagram, strokeWidth: 2, r: 4 }}
                                                        activeDot={{ r: 6, strokeWidth: 0 }}
                                                    />
                                                )}

                                            </LineChart>
                                        </ResponsiveContainer>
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
                                            <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>No data yet</p>
                                            <p style={{ fontSize: '13px' }}>Connect accounts or click "Refresh" to load data</p>
                                        </div>
                                    )}
                                </div>
                                {/* Platform Legend Toggles */}
                                <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                                    {platforms.filter(p => connections[p.id]).map(p => (
                                        <button
                                            key={p.id}
                                            onClick={() => togglePlatformFilter(p.id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                padding: '6px 12px',
                                                borderRadius: '6px',
                                                border: 'none',
                                                background: selectedPlatforms.includes(p.id) ? `${p.color}15` : 'transparent',
                                                cursor: 'pointer',
                                                opacity: selectedPlatforms.includes(p.id) ? 1 : 0.5,
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <div style={{
                                                width: '12px',
                                                height: '12px',
                                                borderRadius: '50%',
                                                background: selectedPlatforms.includes(p.id) ? p.color : '#d1d5db'
                                            }} />
                                            <i className={`fa-brands ${p.icon}`} style={{ color: selectedPlatforms.includes(p.id) ? p.color : '#9ca3af', fontSize: '14px' }} />
                                            <span style={{ color: selectedPlatforms.includes(p.id) ? '#374151' : '#9ca3af', fontSize: '13px', fontWeight: '500' }}>{p.name}</span>
                                        </button>
                                    ))}
                                </div>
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
                            {/* Connected Profiles Overview */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                                    Connected Profiles
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {Object.entries(realStats).filter(([_, stats]) => stats).map(([platform, stats]) => (
                                        <div
                                            key={platform}
                                            style={{
                                                display: 'flex',
                                                gap: '12px',
                                                alignItems: 'center',
                                                padding: '12px',
                                                borderRadius: '8px',
                                                background: '#f9fafb'
                                            }}
                                        >
                                            <div style={{ position: 'relative', width: '48px', height: '48px', flexShrink: 0 }}>
                                                {stats.avatar ? (
                                                    <img
                                                        src={stats.avatar}
                                                        alt=""
                                                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                                    />
                                                ) : (
                                                    <div style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        borderRadius: '50%',
                                                        background: platforms.find(p => p.id === platform)?.color || '#6b7280',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}>
                                                        <i className={`fa-brands fa-${platform === 'twitter' ? 'x-twitter' : platform}`} style={{ color: 'white', fontSize: '20px' }} />
                                                    </div>
                                                )}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
                                                    {stats.displayName || stats.username || 'Unknown'}
                                                </h4>
                                                <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                                    @{stats.username?.replace('@', '') || ''} · {platform.charAt(0).toUpperCase() + platform.slice(1)}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                                                    {(stats.followers || 0).toLocaleString()}
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#6b7280' }}>followers</div>
                                            </div>
                                        </div>
                                    ))}
                                    {Object.keys(realStats).filter(k => realStats[k]).length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '24px', color: '#6b7280' }}>
                                            <i className="fa-solid fa-user-plus" style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }} />
                                            <p style={{ fontSize: '14px' }}>No profiles connected yet</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Quick Stats */}
                            <div style={{
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                                    Account Stats
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {Object.entries(realStats).filter(([_, stats]) => stats).map(([platform, stats]) => (
                                        <div
                                            key={platform}
                                            style={{
                                                padding: '16px',
                                                background: '#f9fafb',
                                                borderRadius: '8px',
                                                border: '1px solid #f3f4f6'
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <i className={`fa-brands fa-${platform === 'twitter' ? 'x-twitter' : platform}`} style={{ color: platforms.find(p => p.id === platform)?.color }} />
                                                    {platform.charAt(0).toUpperCase() + platform.slice(1)}
                                                </span>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
                                                <div>
                                                    <span style={{ color: '#6b7280' }}>Posts: </span>
                                                    <span style={{ fontWeight: '600', color: '#111827' }}>{(stats.posts || 0).toLocaleString()}</span>
                                                </div>
                                                {stats.likes && (
                                                    <div>
                                                        <span style={{ color: '#6b7280' }}>Likes: </span>
                                                        <span style={{ fontWeight: '600', color: '#111827' }}>{stats.likes.toLocaleString()}</span>
                                                    </div>
                                                )}
                                                {stats.views && (
                                                    <div>
                                                        <span style={{ color: '#6b7280' }}>Views: </span>
                                                        <span style={{ fontWeight: '600', color: '#111827' }}>{stats.views.toLocaleString()}</span>
                                                    </div>
                                                )}
                                                {stats.following && (
                                                    <div>
                                                        <span style={{ color: '#6b7280' }}>Following: </span>
                                                        <span style={{ fontWeight: '600', color: '#111827' }}>{stats.following.toLocaleString()}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {Object.keys(realStats).filter(k => realStats[k]).length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '24px', color: '#6b7280' }}>
                                            <i className="fa-solid fa-chart-bar" style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }} />
                                            <p style={{ fontSize: '14px' }}>Connect accounts to see stats</p>
                                        </div>
                                    )}
                                </div>
                                <p style={{ marginTop: '16px', fontSize: '12px', color: '#6b7280', lineHeight: '1.5' }}>
                                    <i className="fa-solid fa-lightbulb" style={{ marginRight: '6px', color: '#f59e0b' }} />
                                    Stats are fetched when you connect your accounts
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
