'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';
import { formatNumber, extractHandleFromUrl } from '@/lib/utils';
import { getAlertConfig, setAlertConfig, getRecentActivity, pollAllChannels } from '@/lib/competitor-monitor';
import { requestNotificationPermission, showCompetitorAlert, hasNotificationPermission } from '@/lib/notifications';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';

export default function WatchlistPage() {
    const router = useRouter();
    const [creators, setCreators] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activity, setActivity] = useState([]);
    const [showActivity, setShowActivity] = useState(false);
    const [checking, setChecking] = useState(false);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [addInput, setAddInput] = useState('');
    const [addPlatform, setAddPlatform] = useState('youtube');

    useEffect(() => {
        const saved = Storage.get('sa_creators', []);
        setTimeout(() => {
            setCreators(saved);
            setLoading(false);
        }, 800);

        loadActivity();
        setNotificationsEnabled(hasNotificationPermission());
    }, []);

    const loadActivity = () => {
        const recentActivity = getRecentActivity(10);
        setActivity(recentActivity);
    };

    const handleRemove = (id) => {
        if (!confirm('Remove from watchlist?')) return;
        const updated = creators.filter(c => c.id !== id);
        setCreators(updated);
        Storage.set('sa_creators', updated);
    };

    const handleNavigation = (view) => {
        if (view === 'channels') {
            router.push('/channels/discover');
            return;
        }
        router.push(`/?view=${view}`);
    };

    const handleToggleAlert = (creatorId) => {
        const config = getAlertConfig(creatorId);
        setAlertConfig(creatorId, !config.enabled);
        // Force re-render
        setCreators([...creators]);
    };

    const handleCheckNow = async () => {
        if (!notificationsEnabled) {
            const granted = await requestNotificationPermission();
            if (!granted) {
                alert('Please enable notifications to receive alerts');
                return;
            }
            setNotificationsEnabled(true);
        }

        setChecking(true);
        try {
            const results = await pollAllChannels();

            if (results.length > 0) {
                results.forEach(result => {
                    result.newVideos.forEach(video => {
                        showCompetitorAlert(result.creator, video);
                    });
                });
                alert(`Found ${results.reduce((sum, r) => sum + r.newVideos.length, 0)} new videos!`);
            } else {
                alert('No new videos found');
            }

            loadActivity();
        } catch (error) {
            console.error('Error checking for updates:', error);
            alert('Error checking for updates');
        } finally {
            setChecking(false);
        }
    };

    const getTrendClass = (val) => val > 0 ? '#10b981' : '#ef4444';
    const getTrendIcon = (val) => val > 0 ? 'fa-arrow-up' : 'fa-arrow-down';

    const getTimeSince = (dateString) => {
        const date = new Date(dateString);
        const seconds = Math.floor((new Date() - date) / 1000);

        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        return `${Math.floor(seconds / 86400)}d ago`;
    };

    return (
        <Layout currentView="watchlist" onNavigate={handleNavigation}>
            <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '32px'
                }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                            Competitor Watchlist
                        </h1>
                        <p style={{ fontSize: '15px', color: '#6b7280' }}>
                            Track and compare performance against key competitors.
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={() => setShowActivity(!showActivity)}
                            style={{
                                padding: '12px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: showActivity ? '#2563eb' : '#374151',
                                background: showActivity ? '#eff6ff' : 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className="fa-solid fa-clock-rotate-left"></i>
                            {showActivity ? 'Hide' : 'Show'} Activity
                        </button>
                        <button
                            onClick={handleCheckNow}
                            disabled={checking}
                            style={{
                                padding: '12px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: checking ? '#9ca3af' : '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: checking ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className={`fa-solid ${checking ? 'fa-circle-notch fa-spin' : 'fa-rotate'}`}></i>
                            {checking ? 'Checking...' : 'Check Now'}
                        </button>
                        <button
                            onClick={() => setShowAddModal(true)}
                            style={{
                                padding: '12px 24px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className="fa-solid fa-plus"></i> Add Competitor
                        </button>
                    </div>
                </div>

                {/* Activity Timeline */}
                {showActivity && activity.length > 0 && (
                    <div style={{
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '24px',
                        marginBottom: '24px'
                    }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '16px' }}>
                            Recent Activity
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {activity.map(item => (
                                <div
                                    key={item.id}
                                    style={{
                                        display: 'flex',
                                        gap: '12px',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        background: '#f9fafb',
                                        border: '1px solid #f3f4f6'
                                    }}
                                >
                                    <img
                                        src={item.creatorAvatar}
                                        alt={item.creatorName}
                                        style={{
                                            width: '48px',
                                            height: '48px',
                                            borderRadius: '50%',
                                            objectFit: 'cover'
                                        }}
                                    />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                                                {item.creatorName}
                                            </span>
                                            <span style={{ fontSize: '13px', color: '#6b7280' }}>
                                                posted {getTimeSince(item.publishedAt)}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '14px', color: '#374151', marginBottom: '6px' }}>
                                            {item.videoTitle}
                                        </div>
                                        <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#6b7280' }}>
                                            <span><i className="fa-regular fa-eye" style={{ marginRight: '4px' }}></i>{formatNumber(item.views)}</span>
                                            <span><i className="fa-regular fa-heart" style={{ marginRight: '4px' }}></i>{formatNumber(item.likes)}</span>
                                        </div>
                                    </div>
                                    <a
                                        href={`https://youtube.com/watch?v=${item.videoId}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            padding: '8px 16px',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: '#2563eb',
                                            background: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '6px',
                                            textDecoration: 'none',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            alignSelf: 'center'
                                        }}
                                    >
                                        <i className="fa-solid fa-external-link"></i>
                                        View
                                    </a>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {loading ? (
                    <div style={{ textAlign: 'center', padding: '80px 0', color: '#6b7280' }}>
                        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '32px', marginBottom: '16px' }}></i>
                        <p>Syncing competitor data...</p>
                    </div>
                ) : creators.length === 0 ? (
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
                            <i className="fa-solid fa-users-viewfinder" style={{ fontSize: '28px', color: '#9ca3af' }}></i>
                        </div>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                            No competitors tracked
                        </h3>
                        <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '24px' }}>
                            Add channels to your watchlist to start comparing.
                        </p>
                        <button
                            onClick={() => router.push('/channels/discover')}
                            style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#2563eb',
                                background: 'transparent',
                                border: 'none',
                                cursor: 'pointer'
                            }}
                        >
                            Find Competitors
                        </button>
                    </div>
                ) : (
                    <div style={{
                        background: 'white',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb',
                        overflow: 'hidden'
                    }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'left',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Channel
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'left',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Platform
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'left',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Followers
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'left',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Velocity (48h)
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'left',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Engagement
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'center',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Alerts
                                    </th>
                                    <th style={{
                                        padding: '16px 24px',
                                        textAlign: 'right',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {creators.map((creator, index) => {
                                    const seed = creator.id.length + (creator.name || '').length;
                                    const velocity = (seed % 20) - 5;
                                    const engagement = ((seed % 5) + 2).toFixed(1);
                                    const alertConfig = getAlertConfig(creator.id);

                                    const platformColors = {
                                        youtube: { bg: '#fee2e2', text: '#dc2626' },
                                        instagram: { bg: '#fce7f3', text: '#db2777' },
                                        tiktok: { bg: '#f3f4f6', text: '#374151' }
                                    };

                                    const colors = platformColors[creator.platform] || platformColors.tiktok;

                                    return (
                                        <tr
                                            key={creator.id}
                                            style={{
                                                borderBottom: index < creators.length - 1 ? '1px solid #f3f4f6' : 'none',
                                                transition: 'background-color 0.15s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                        >
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <img
                                                        src={creator.avatar}
                                                        alt={creator.name}
                                                        style={{
                                                            width: '44px',
                                                            height: '44px',
                                                            borderRadius: '50%',
                                                            objectFit: 'cover',
                                                            border: '2px solid #f3f4f6'
                                                        }}
                                                    />
                                                    <div>
                                                        <div style={{
                                                            fontSize: '14px',
                                                            fontWeight: '600',
                                                            color: '#111827',
                                                            marginBottom: '2px'
                                                        }}>
                                                            {creator.name}
                                                        </div>
                                                        <div style={{
                                                            fontSize: '13px',
                                                            color: '#6b7280',
                                                            maxWidth: '200px',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap'
                                                        }}>
                                                            {creator.handle || creator.name}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px' }}>
                                                <span style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '6px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    background: colors.bg,
                                                    color: colors.text,
                                                    textTransform: 'capitalize'
                                                }}>
                                                    <i className={`fa-brands fa-${creator.platform}`}></i>
                                                    {creator.platform}
                                                </span>
                                            </td>
                                            <td style={{ padding: '20px 24px', fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                                                {formatNumber(creator.subscriberCount)}
                                            </td>
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    color: getTrendClass(velocity)
                                                }}>
                                                    <i className={`fa-solid ${getTrendIcon(velocity)}`} style={{ fontSize: '12px' }}></i>
                                                    {Math.abs(velocity)}%
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px', fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                                                {engagement}%
                                            </td>
                                            <td style={{ padding: '20px 24px', textAlign: 'center' }}>
                                                <button
                                                    onClick={() => handleToggleAlert(creator.id)}
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '6px',
                                                        border: '1px solid',
                                                        borderColor: alertConfig.enabled ? '#bfdbfe' : '#e5e7eb',
                                                        background: alertConfig.enabled ? '#eff6ff' : 'white',
                                                        color: alertConfig.enabled ? '#2563eb' : '#9ca3af',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        transition: 'all 0.15s',
                                                        fontSize: '14px'
                                                    }}
                                                    title={alertConfig.enabled ? 'Alerts enabled' : 'Alerts disabled'}
                                                >
                                                    <i className={`fa-solid fa-bell${alertConfig.enabled ? '' : '-slash'}`}></i>
                                                </button>
                                            </td>
                                            <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                                                    <button
                                                        onClick={() => {
                                                            router.push(`/competitor-analytics?id=${creator.id}&platform=${creator.platform}`);
                                                        }}
                                                        style={{
                                                            width: '32px',
                                                            height: '32px',
                                                            borderRadius: '6px',
                                                            border: '1px solid #e5e7eb',
                                                            background: 'white',
                                                            color: '#6b7280',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            transition: 'all 0.15s',
                                                            fontSize: '14px'
                                                        }}
                                                        onMouseEnter={(e) => {
                                                            e.currentTarget.style.background = '#f9fafb';
                                                            e.currentTarget.style.color = '#111827';
                                                            e.currentTarget.style.borderColor = '#d1d5db';
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.background = 'white';
                                                            e.currentTarget.style.color = '#6b7280';
                                                            e.currentTarget.style.borderColor = '#e5e7eb';
                                                        }}
                                                        title="View Analytics"
                                                    >
                                                        <i className="fa-solid fa-chart-line"></i>
                                                    </button>
                                                    <button
                                                        onClick={() => handleRemove(creator.id)}
                                                        style={{
                                                            width: '32px',
                                                            height: '32px',
                                                            borderRadius: '6px',
                                                            border: '1px solid #e5e7eb',
                                                            background: 'white',
                                                            color: '#9ca3af',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            transition: 'all 0.15s',
                                                            fontSize: '14px'
                                                        }}
                                                        onMouseEnter={(e) => {
                                                            e.currentTarget.style.background = '#fee2e2';
                                                            e.currentTarget.style.color = '#dc2626';
                                                            e.currentTarget.style.borderColor = '#fca5a5';
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.background = 'white';
                                                            e.currentTarget.style.color = '#9ca3af';
                                                            e.currentTarget.style.borderColor = '#e5e7eb';
                                                        }}
                                                        title="Remove from watchlist"
                                                    >
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Competitor Modal */}
            {showAddModal && (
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
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '12px',
                        width: '100%',
                        maxWidth: '400px',
                        padding: '24px'
                    }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px' }}>Add Competitor</h3>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Platform</label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {['youtube', 'instagram', 'tiktok'].map(p => (
                                    <button
                                        key={p}
                                        onClick={() => setAddPlatform(p)}
                                        style={{
                                            flex: 1,
                                            padding: '8px',
                                            borderRadius: '6px',
                                            border: `1px solid ${addPlatform === p ? '#2563eb' : '#e5e7eb'}`,
                                            background: addPlatform === p ? '#eff6ff' : 'white',
                                            color: addPlatform === p ? '#2563eb' : '#6b7280',
                                            cursor: 'pointer',
                                            textTransform: 'capitalize',
                                            fontSize: '13px',
                                            fontWeight: '600'
                                        }}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                {addPlatform === 'youtube' ? 'Channel ID or Handle' : 'Username'}
                            </label>
                            <input
                                type="text"
                                value={addInput}
                                onChange={(e) => setAddInput(e.target.value)}
                                placeholder={addPlatform === 'youtube' ? 'e.g. UC123... or @channel' : 'e.g. username'}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    borderRadius: '8px',
                                    border: '1px solid #d1d5db',
                                    fontSize: '14px'
                                }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowAddModal(false)}
                                style={{
                                    padding: '8px 16px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#6b7280',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={async () => {
                                    if (!addInput.trim()) return;
                                    setChecking(true);

                                    const query = addInput.trim();
                                    const platform = addPlatform;

                                    try {
                                        // 1. Resolve handle (clean up URL if pasted)
                                        const handle = query.includes('/') || query.includes('@') ? extractHandleFromUrl(query) : query;
                                        if (!handle && platform !== 'youtube') throw new Error('Invalid input');

                                        // 2. Fetch Creator & Videos
                                        let newVideos = [];
                                        let creator = null;

                                        if (platform === 'youtube') {
                                            creator = await YouTube.resolveChannel(query);

                                            // Check duplicates by ID
                                            if (creators.find(c => c.id === creator.id)) {
                                                alert('Channel already added!');
                                                setChecking(false);
                                                return;
                                            }
                                            newVideos = await YouTube.fetchVideos(creator.id);
                                        }
                                        else if (platform === 'instagram') {
                                            newVideos = await Instagram.fetchVideos(query);
                                            if (newVideos.length > 0) {
                                                creator = {
                                                    id: String(newVideos[0].creatorId || handle),
                                                    name: newVideos[0].channelTitle || handle,
                                                    platform: 'instagram',
                                                    subscriberCount: newVideos[0].authorFollowers || 0,
                                                    avatar: newVideos[0].authorAvatar || `https://ui-avatars.com/api/?name=${handle}&background=E1306C&color=fff`,
                                                    handle: handle
                                                };
                                            }
                                        }
                                        else if (platform === 'tiktok') {
                                            newVideos = await TikTok.fetchVideos(query);
                                            if (newVideos.length > 0) {
                                                creator = {
                                                    id: String(newVideos[0].creatorId || handle),
                                                    name: newVideos[0].channelTitle || handle,
                                                    platform: 'tiktok',
                                                    subscriberCount: newVideos[0].authorFollowers || 0,
                                                    avatar: newVideos[0].authorAvatar || `https://ui-avatars.com/api/?name=${handle}&background=000&color=fff`,
                                                    handle: handle
                                                };
                                            }
                                        }

                                        if (!creator && newVideos.length > 0) {
                                            creator = {
                                                id: String(newVideos[0].creatorId),
                                                name: newVideos[0].channelTitle,
                                                subscriberCount: newVideos[0].authorFollowers || 0,
                                                avatar: newVideos[0].authorAvatar || newVideos[0].thumbnail,
                                                platform: platform,
                                                handle: handle
                                            };
                                        }

                                        if (!creator) throw new Error('Could not resolve channel/profile. Try a direct URL.');

                                        if (creators.find(c => c.id === creator.id)) {
                                            alert('Channel already added!');
                                            setChecking(false);
                                            return;
                                        }

                                        // 3. Save Creator
                                        const updatedCreators = [...creators, creator];
                                        setCreators(updatedCreators);
                                        Storage.set('sa_creators', updatedCreators);

                                        // 4. Save Videos
                                        if (newVideos.length > 0) {
                                            const currentVideos = Storage.get('sa_videos', []);
                                            const allVideos = [...currentVideos, ...newVideos];
                                            const analyzed = Analytics.analyze(allVideos, 3.0, 2000, updatedCreators);
                                            Storage.set('sa_videos', analyzed);
                                        }

                                        // 5. Enable Alerts
                                        setAlertConfig(creator.id, true);

                                        setShowAddModal(false);
                                        setAddInput('');

                                    } catch (e) {
                                        console.error(e);
                                        alert('Failed to add competitor: ' + e.message);
                                    } finally {
                                        setChecking(false);
                                    }
                                }}
                                disabled={checking}
                                style={{
                                    padding: '8px 16px',
                                    background: checking ? '#9ca3af' : '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    color: 'white',
                                    cursor: checking ? 'wait' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                {checking ? (
                                    <>
                                        <i className="fa-solid fa-spinner fa-spin"></i> Adding...
                                    </>
                                ) : (
                                    'Add Competitor'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )
            }
        </Layout >
    );
}
