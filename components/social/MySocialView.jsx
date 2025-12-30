'use client';
import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Storage } from '@/lib/storage';
import { formatNumber } from '@/lib/utils';

export default function MySocialView() {
    const [videos, setVideos] = useState([]);
    const [creators, setCreators] = useState([]);
    const [timeframe, setTimeframe] = useState('Monthly');

    useEffect(() => {
        const allVideos = Storage.get('sa_videos', []);
        const allCreators = Storage.get('sa_creators', []);
        setVideos(allVideos);
        setCreators(allCreators);
    }, []);

    const stats = useMemo(() => {
        let totalViews = 0;
        let totalFollowers = 0;
        videos.forEach(v => { totalViews += (Number(v.views) || 0); });
        creators.forEach(c => { totalFollowers += (Number(c.subscriberCount) || 0); });
        return { totalViews, totalFollowers, totalContent: videos.length };
    }, [videos, creators]);

    const chartData = useMemo(() => {
        const totals = { youtube: 0, tiktok: 0, instagram: 0 };
        videos.forEach(v => {
            const p = v.platform || 'youtube';
            if (totals[p] !== undefined) totals[p] += (Number(v.views) || 0);
        });
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
        return months.map((m, i) => {
            const progress = (i + 1) / 7;
            const growthFactor = progress * progress;
            return {
                name: m,
                youtube: Math.floor(totals.youtube * 0.3 + (totals.youtube * 0.7 * growthFactor)),
                tiktok: Math.floor(totals.tiktok * 0.2 + (totals.tiktok * 0.8 * growthFactor * 1.3)),
                instagram: Math.floor(totals.instagram * 0.4 + (totals.instagram * 0.6 * growthFactor * 0.9))
            };
        });
    }, [videos]);

    const contentStats = [
        { label: 'Videos', count: videos.filter(v => v.platform === 'youtube').length, platform: 'YouTube', icon: 'fa-youtube', color: '#ef4444' },
        { label: 'Shorts', count: videos.filter(v => v.platform === 'tiktok').length, platform: 'TikTok', icon: 'fa-tiktok', color: '#10b981' },
        { label: 'Reels', count: videos.filter(v => v.platform === 'instagram').length, platform: 'Instagram', icon: 'fa-instagram', color: '#8b5cf6' },
    ];

    return (
        <div className="welcome-container">
            {/* Header */}
            <div className="welcome-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ fontSize: '16px', color: '#666', marginBottom: '8px' }}>📊 Analytics</div>
                    <h2>My Social Dashboard</h2>
                </div>
                <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fa-solid fa-calendar"></i>
                    Last 30 Days
                    <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
                </button>
            </div>

            {/* Top Metrics Row */}
            <div className="action-cards-row" style={{ marginBottom: '32px' }}>
                <div className="action-card" style={{ cursor: 'default' }}>
                    <div className="action-icon" style={{ background: '#f0fdf4', color: '#10b981' }}>
                        <i className="fa-solid fa-eye"></i>
                    </div>
                    <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>{formatNumber(stats.totalViews)}</h3>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        Reach <span style={{ color: '#10b981', fontWeight: 600 }}>+10%</span>
                    </p>
                </div>

                <div className="action-card" style={{ cursor: 'default' }}>
                    <div className="action-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                        <i className="fa-solid fa-users"></i>
                    </div>
                    <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>{formatNumber(stats.totalFollowers)}</h3>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        Followers <span style={{ color: '#10b981', fontWeight: 600 }}>+4%</span>
                    </p>
                </div>

                <div className="action-card" style={{ cursor: 'default' }}>
                    <div className="action-icon" style={{ background: '#faf5ff', color: '#8b5cf6' }}>
                        <i className="fa-solid fa-layer-group"></i>
                    </div>
                    <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>{stats.totalContent} Uploads</h3>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        Content <span style={{ color: '#10b981', fontWeight: 600 }}>+2%</span>
                    </p>
                </div>

                <div className="action-card" style={{ cursor: 'default' }}>
                    <div className="action-icon" style={{ background: '#fffbeb', color: '#f59e0b' }}>
                        <i className="fa-solid fa-dollar-sign"></i>
                    </div>
                    <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>$10,711</h3>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        Revenue <span style={{ color: '#10b981', fontWeight: 600 }}>+5%</span>
                    </p>
                </div>
            </div>

            {/* Main Content Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
                {/* Chart Section */}
                <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <div>
                            <h3 style={{ marginBottom: '4px' }}>Reach Overview</h3>
                            <p>Cross-platform performance</p>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
                            {['Monthly', 'Weekly', 'Today'].map(tf => (
                                <button
                                    key={tf}
                                    onClick={() => setTimeframe(tf)}
                                    style={{
                                        padding: '8px 16px',
                                        borderRadius: '6px',
                                        border: 'none',
                                        background: timeframe === tf ? 'white' : 'transparent',
                                        color: timeframe === tf ? '#111827' : '#6b7280',
                                        fontWeight: 500,
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: timeframe === tf ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                                    }}
                                >
                                    {tf}
                                </button>
                            ))}
                        </div>
                    </div>

                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
                            <Tooltip
                                contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                                formatter={(val) => val.toLocaleString()}
                            />
                            <Line type="monotone" dataKey="youtube" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 4 }} />
                            <Line type="monotone" dataKey="tiktok" stroke="#d1d5db" strokeWidth={2} dot={false} strokeDasharray="5 5" />
                            <Line type="monotone" dataKey="instagram" stroke="#e5e7eb" strokeWidth={2} dot={false} strokeDasharray="5 5" />
                        </LineChart>
                    </ResponsiveContainer>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                        {[
                            { name: 'YouTube', icon: 'fa-youtube', color: '#10b981' },
                            { name: 'TikTok', icon: 'fa-tiktok', color: '#9ca3af' },
                            { name: 'Instagram', icon: 'fa-instagram', color: '#d1d5db' }
                        ].map(p => (
                            <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <i className={`fa-brands ${p.icon}`} style={{ color: p.color }}></i>
                                <span style={{ color: '#6b7280', fontSize: '14px' }}>{p.name}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Content Overview */}
                    <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                        <h3 style={{ marginBottom: '4px' }}>Content</h3>
                        <p style={{ marginBottom: '24px' }}>By platform</p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {contentStats.map((stat, idx) => (
                                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{
                                        width: '48px', height: '48px', borderRadius: '12px',
                                        background: `${stat.color}15`,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        <i className={`fa-brands ${stat.icon}`} style={{ color: stat.color, fontSize: '20px' }}></i>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{stat.count}</div>
                                        <div style={{ fontSize: '13px', color: '#6b7280' }}>{stat.platform} {stat.label}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Revenue Breakdown */}
                    <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                        <h3 style={{ marginBottom: '4px' }}>Revenue</h3>
                        <p style={{ marginBottom: '24px' }}>By source</p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {[
                                { label: 'Sponsored', pct: 60, color: '#10b981' },
                                { label: 'AdSense', pct: 25, color: '#2563eb' },
                                { label: 'Patreon', pct: 15, color: '#8b5cf6' }
                            ].map((item, idx) => (
                                <div key={idx}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '14px', color: '#374151' }}>{item.label}</span>
                                        <span style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{item.pct}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${item.pct}%`, height: '100%', background: item.color, borderRadius: '4px' }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
