'use client';

import { useState, useEffect } from 'react';
import { analyzeTrendingTopics } from '@/lib/rss-feed';

export default function TrendingWidget() {
    const [trends, setTrends] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadTrends();
    }, []);

    const loadTrends = () => {
        // 10 days of history
        const analyzed = analyzeTrendingTopics(10);
        setTrends(analyzed.slice(0, 5)); // Top 5
        setLoading(false);
    };

    if (loading) return (
        <div style={{ padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', height: '100%' }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ color: '#9ca3af' }}></i> Loading Trends...
        </div>
    );

    return (
        <div style={{ padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', margin: 0 }}>
                    🔥 Trending Topics
                </h3>
                <span style={{ fontSize: '11px', color: '#6b7280', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>RSS</span>
            </div>

            {trends.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: '13px' }}>
                    No trends detected yet. Add more RSS feeds!
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {trends.map((trend, i) => (
                        <div key={trend.keyword} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: i === 0 ? '#dc2626' : '#374151',
                                    width: '20px',
                                    textAlign: 'center'
                                }}>
                                    {i + 1}
                                </span>
                                <span style={{ fontSize: '14px', color: '#374151', textTransform: 'capitalize' }}>
                                    {trend.keyword}
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280' }}>
                                    {trend.mentions} mentions
                                </span>
                                {trend.growth > 0 && (
                                    <span style={{ fontSize: '11px', color: '#16a34a' }}>
                                        <i className="fa-solid fa-arrow-up"></i>
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <button
                onClick={() => window.location.href = '/feeds'}
                style={{
                    marginTop: 'auto',
                    paddingTop: '16px',
                    fontSize: '12px',
                    color: '#2563eb',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontWeight: '500'
                }}>
                View News Feed <i className="fa-solid fa-arrow-right" style={{ marginLeft: '4px' }}></i>
            </button>
        </div>
    );
}
