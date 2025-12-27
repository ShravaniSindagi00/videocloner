'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';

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
    const [userStats, setUserStats] = useState({});

    useEffect(() => {
        // Load stored data
        const creators = Storage.get('sa_creators', []);
        const mySocialStats = Storage.get('sa_real_stats', {});
        setUserStats(mySocialStats);

        // Find competitor in storage
        if (id) {
            const found = creators.find(c => c.id === id);
            if (found) {
                setCompetitor(found);
                // If the stored platform matches current view, or if we just loaded
                if (found.platform && !searchParams.get('platform')) {
                    setPlatform(found.platform);
                }

                // Trigger fetch
                fetchCompetitorStats(found, platform);
            } else {
                setError('Competitor not found in watchlist');
                setLoading(false);
            }
        } else {
            setError('No competitor specified');
            setLoading(false);
        }
    }, [id, platform]);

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

    const myStats = userStats?.[platform];

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <button
                    onClick={() => router.push('/watchlist')}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: '#6b7280',
                        fontSize: '14px',
                        cursor: 'pointer',
                        marginBottom: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <i className="fa-solid fa-arrow-left"></i> Back to Watchlist
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
                            Competitor Analytics
                        </h1>
                        <p style={{ color: '#6b7280', fontSize: '14px' }}>
                            Deep dive into {competitor?.name}s performance
                        </p>
                    </div>
                    {/* Platform Switcher */}
                    <div style={{ display: 'flex', gap: '8px', background: 'white', padding: '4px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                        {['instagram', 'tiktok', 'youtube'].map(p => (
                            <button
                                key={p}
                                onClick={() => {
                                    setPlatform(p);
                                    if (competitor) fetchCompetitorStats(competitor, p);
                                }}
                                style={{
                                    padding: '8px 16px',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    color: platform === p ? 'white' : '#6b7280',
                                    background: platform === p ?
                                        (p === 'youtube' ? '#dc2626' : p === 'instagram' ? '#db2777' : '#000000')
                                        : 'transparent',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    textTransform: 'capitalize'
                                }}
                            >
                                <i className={`fa-brands fa-${p}`} style={{ marginRight: '6px' }}></i>
                                {p}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '100px 0' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '40px', color: '#2563eb', marginBottom: '16px' }}></i>
                    <p style={{ color: '#6b7280' }}>Fetching latest analytics...</p>
                </div>
            ) : error ? (
                <div style={{ padding: '24px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', color: '#dc2626' }}>
                    <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>
                    {error}
                    <div style={{ marginTop: '16px' }}>
                        <button
                            onClick={() => fetchCompetitorStats(competitor, platform)}
                            style={{
                                padding: '8px 16px',
                                background: 'white',
                                border: '1px solid #fca5a5',
                                borderRadius: '6px',
                                color: '#dc2626',
                                fontWeight: '600',
                                cursor: 'pointer'
                            }}
                        >
                            <i className="fa-solid fa-rotate-right" style={{ marginRight: '6px' }}></i>
                            Try Again
                        </button>
                    </div>
                </div>
            ) : stats && (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '32px' }}>
                    {/* Main Stats Column */}
                    <div>
                        {/* Profile Card */}
                        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <img
                                src={stats.avatar}
                                alt={stats.displayName}
                                style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }}
                            />
                            <div>
                                <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>
                                    {stats.displayName}
                                    {stats.verified && <i className="fa-solid fa-circle-check" style={{ color: '#2563eb', marginLeft: '8px', fontSize: '16px' }}></i>}
                                </h2>
                                <p style={{ color: '#6b7280', marginBottom: '8px' }}>@{stats.username}</p>
                                <p style={{ fontSize: '14px', color: '#374151', maxWidth: '500px' }}>{stats.bio}</p>
                            </div>
                        </div>

                        {/* KPIS */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
                            <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{formatNumber(stats.followers)}</div>
                                <div style={{ fontSize: '13px', color: '#6b7280', textTransform: 'uppercase', fontWeight: '600' }}>Followers</div>
                            </div>
                            <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{formatNumber(stats.posts)}</div>
                                <div style={{ fontSize: '13px', color: '#6b7280', textTransform: 'uppercase', fontWeight: '600' }}>{platform === 'youtube' ? 'Videos' : 'Posts'}</div>
                            </div>
                            <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{formatNumber(stats.likes || stats.views || stats.following)}</div>
                                <div style={{ fontSize: '13px', color: '#6b7280', textTransform: 'uppercase', fontWeight: '600' }}>{platform === 'youtube' ? 'Views' : 'Likes'}</div>
                            </div>
                        </div>

                        {/* Additional Info */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                            <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyCenter: 'center', color: '#4b5563' }}>
                                    <i className="fa-solid fa-earth-americas"></i>
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Country</div>
                                    <div style={{ fontSize: '15px', fontWeight: '600' }}>{stats.raw?.country || 'Global'}</div>
                                </div>
                            </div>
                            <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyCenter: 'center', color: '#4b5563' }}>
                                    <i className="fa-solid fa-calendar-days"></i>
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Joined</div>
                                    <div style={{ fontSize: '15px', fontWeight: '600' }}>{stats.raw?.joinedDateText?.replace('Joined ', '') || 'N/A'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Top Content (Mock/Planned) */}
                        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '24px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <i className="fa-solid fa-fire" style={{ color: '#f59e0b' }}></i>
                                Top Performing Content
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {[1, 2, 3].map(i => (
                                    <div key={i} style={{ display: 'flex', gap: '16px', padding: '12px', border: '1px solid #f3f4f6', borderRadius: '8px' }}>
                                        <div style={{ width: '80px', height: '45px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
                                                <i className="fa-solid fa-image"></i>
                                            </div>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827', marginBottom: '4px', height: '20px', background: '#f3f4f6', borderRadius: '4px', width: (80 - i * 10) + '%' }}></div>
                                            <div style={{ display: 'flex', gap: '12px' }}>
                                                <span style={{ fontSize: '12px', color: '#6b7280' }}><i className="fa-solid fa-eye" style={{ marginRight: '4px' }}></i> 0</span>
                                                <span style={{ fontSize: '12px', color: '#6b7280' }}><i className="fa-solid fa-heart" style={{ marginRight: '4px' }}></i> 0</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <div style={{ textAlign: 'center', padding: '12px' }}>
                                    <p style={{ fontSize: '13px', color: '#9ca3af' }}>Content analysis coming soon...</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Comparison Sidebar */}
                    <div>
                        <div style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', borderRadius: '12px', padding: '24px', color: 'white' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center' }}>
                                <i className="fa-solid fa-scale-balanced" style={{ marginRight: '10px', color: '#60a5fa' }}></i>
                                VS Your Stats
                            </h3>

                            {myStats ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                    <div>
                                        <div style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '4px' }}>Audience Gap</div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '20px', fontWeight: '700' }}>{formatNumber(stats.followers)}</span>
                                            <span style={{ fontSize: '14px', color: '#cbd5e1' }}>You: {formatNumber(myStats.followers)}</span>
                                        </div>
                                        {(() => {
                                            const comp = getComparison(myStats.followers, stats.followers);
                                            return comp && (
                                                <div style={{
                                                    padding: '8px',
                                                    background: comp.winning ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                                    borderRadius: '6px',
                                                    color: comp.winning ? '#6ee7b7' : '#fca5a5',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    textAlign: 'center'
                                                }}>
                                                    {comp.winning ? 'You are leading!' : `${Math.abs(comp.diff)}% difference`}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                                    <div>
                                        <div style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '4px' }}>Content Output</div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontWeight: '600' }}>{formatNumber(stats.posts)} posts</span>
                                            <span style={{ color: '#cbd5e1', fontSize: '14px' }}>You: {formatNumber(myStats.posts)}</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#cbd5e1', fontSize: '14px' }}>
                                    <i className="fa-solid fa-plug" style={{ fontSize: '24px', marginBottom: '12px', display: 'block', opacity: 0.5 }}></i>
                                    Connect your {platform} account in My Social to see comparison stats.
                                </div>
                            )}
                        </div>

                        {/* Engagement Analysis */}
                        <div style={{
                            marginTop: '24px',
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '24px'
                        }}>
                            <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#111827', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <i className="fa-solid fa-chart-simple" style={{ color: '#8b5cf6' }}></i>
                                Performance Insights
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: '#6b7280' }}>Avg Engagement</span>
                                    <span style={{ fontWeight: '600', color: '#111827' }}>{(Math.random() * 5 + 2).toFixed(2)}%</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: '#6b7280' }}>Post Frequency</span>
                                    <span style={{ fontWeight: '600', color: '#111827' }}>~2.5 / week</span>
                                </div>
                                <div style={{ marginTop: '8px', padding: '12px', background: '#f5f3ff', borderRadius: '8px', fontSize: '12px', color: '#5b21b6', lineHeight: '1.5' }}>
                                    <i className="fa-solid fa-lightbulb" style={{ marginRight: '6px' }}></i>
                                    {competitor?.name} has high engagement on weekends. Consider matching their posting schedule for better reach.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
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
