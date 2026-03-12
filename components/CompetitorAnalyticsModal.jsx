'use client';

import { useState, useEffect } from 'react';
import { Storage } from '@/lib/storage';
import { apiUtil } from '@/lib/api/apiUtil';

export default function CompetitorAnalyticsModal({ isOpen, onClose, competitor, userStats }) {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState(null);
    const [platform, setPlatform] = useState('instagram');
    const [error, setError] = useState(null);
    const [autoFetched, setAutoFetched] = useState(false);

    const platforms = [
        { id: 'instagram', name: 'Instagram', icon: 'fa-instagram', color: '#db2777' },
        { id: 'tiktok', name: 'TikTok', icon: 'fa-tiktok', color: '#000000' },
        { id: 'youtube', name: 'YouTube', icon: 'fa-youtube', color: '#dc2626' }
    ];

    // Auto-fetch when modal opens with competitor data
    useEffect(() => {
        if (isOpen && competitor) {
            // Set platform based on competitor's platform
            const competitorPlatform = competitor.platform || 'youtube';
            setPlatform(competitorPlatform);

            // Get handle based on platform
            let handle = null;

            if (competitorPlatform === 'youtube') {
                // For YouTube, use id (channel ID), customUrl, or handle - NOT name
                handle = competitor.id || competitor.customUrl || competitor.handle;
            } else if (competitorPlatform === 'instagram' || competitorPlatform === 'tiktok') {
                // For Instagram/TikTok, use handle or username
                handle = competitor.handle || competitor.username;
            }

            // Auto-fetch if we have a handle
            if (handle) {
                setAutoFetched(true);
                fetchCompetitorStats(handle, competitorPlatform);
            } else {
                setAutoFetched(false);
            }
        } else if (!isOpen) {
            // Reset when modal closes
            setStats(null);
            setError(null);
            setAutoFetched(false);
        }
    }, [isOpen, competitor]);

    const fetchCompetitorStats = async (handle, selectedPlatform) => {
        setLoading(true);
        setError(null);

        try {
            const data = await apiUtil.get('/api/social-stats', {
                params: { handle, platform: selectedPlatform }
            });

            if (data.success) {
                setStats(data.stats);
            } else {
                setError(data.error || 'Failed to fetch stats');
                setStats(null);
            }
        } catch (err) {
            setError(err?.data?.error || err.message);
            setStats(null);
        } finally {
            setLoading(false);
        }
    };

    const handlePlatformChange = (newPlatform) => {
        setPlatform(newPlatform);
        if (competitor) {
            let handle = null;
            if (newPlatform === 'youtube') {
                handle = competitor.id || competitor.customUrl || competitor.handle;
            } else {
                handle = competitor.handle || competitor.username;
            }
            if (handle) {
                fetchCompetitorStats(handle, newPlatform);
            }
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

    // Get user's stats for the selected platform
    const myStats = userStats?.[platform];

    if (!isOpen) return null;

    return (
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
                borderRadius: '16px',
                maxWidth: '700px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'auto'
            }}>
                {/* Header */}
                <div style={{
                    padding: '24px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                            🔍 Competitor Analytics
                        </h3>
                        <p style={{ fontSize: '14px', color: '#6b7280' }}>
                            {competitor?.name || 'Analyze their performance'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#f3f4f6',
                            cursor: 'pointer',
                            fontSize: '18px',
                            color: '#6b7280'
                        }}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                {/* Platform Filter */}
                <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
                        Select Platform
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {platforms.map(p => (
                            <button
                                key={p.id}
                                onClick={() => handlePlatformChange(p.id)}
                                style={{
                                    padding: '10px 18px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: platform === p.id ? 'white' : '#374151',
                                    background: platform === p.id ? p.color : 'white',
                                    border: `1px solid ${platform === p.id ? p.color : '#e5e7eb'}`,
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <i className={`fa-brands ${p.icon}`}></i>
                                {p.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div style={{ padding: '20px 24px' }}>
                    {/* Loading State */}
                    {loading && (
                        <div style={{ textAlign: 'center', padding: '40px' }}>
                            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '32px', color: '#2563eb', marginBottom: '12px' }}></i>
                            <p style={{ fontSize: '14px', color: '#6b7280' }}>Loading analytics...</p>
                        </div>
                    )}

                    {/* Error State */}
                    {!loading && error && (
                        <div>
                            <div style={{
                                padding: '16px',
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: '8px',
                                color: '#dc2626',
                                marginBottom: '20px'
                            }}>
                                <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>
                                {error}
                            </div>

                            {/* Manual Input Fallback */}
                            <div style={{ marginTop: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Try entering username manually
                                </label>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <input
                                        type="text"
                                        placeholder={`Enter ${platform} username`}
                                        id="manual-handle-input"
                                        style={{
                                            flex: 1,
                                            padding: '12px',
                                            fontSize: '14px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px'
                                        }}
                                    />
                                    <button
                                        onClick={() => {
                                            const handle = document.getElementById('manual-handle-input').value;
                                            if (handle) fetchCompetitorStats(handle, platform);
                                        }}
                                        style={{
                                            padding: '12px 24px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: '#2563eb',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <i className="fa-solid fa-search"></i> Analyze
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Stats Display */}
                    {!loading && stats && (
                        <div>
                            {/* Profile Header */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                marginBottom: '24px',
                                padding: '16px',
                                background: '#f9fafb',
                                borderRadius: '12px'
                            }}>
                                {stats.avatar && (
                                    <img
                                        src={stats.avatar}
                                        alt={stats.displayName}
                                        style={{
                                            width: '64px',
                                            height: '64px',
                                            borderRadius: '50%',
                                            objectFit: 'cover'
                                        }}
                                    />
                                )}
                                <div>
                                    <h4 style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
                                        {stats.displayName}
                                        {stats.verified && (
                                            <i className="fa-solid fa-circle-check" style={{ color: '#2563eb', marginLeft: '6px', fontSize: '14px' }}></i>
                                        )}
                                    </h4>
                                    <p style={{ fontSize: '14px', color: '#6b7280' }}>@{stats.username?.replace('@', '') || ''}</p>
                                </div>
                            </div>

                            {/* Stats Grid */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '16px',
                                marginBottom: '24px'
                            }}>
                                <div style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
                                        {formatNumber(stats.followers)}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6b7280' }}>Followers</div>
                                </div>
                                <div style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
                                        {formatNumber(stats.posts)}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                        {platform === 'youtube' ? 'Videos' : 'Posts'}
                                    </div>
                                </div>
                                <div style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827' }}>
                                        {formatNumber(stats.likes || stats.views || stats.following)}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                        {platform === 'youtube' ? 'Views' : platform === 'tiktok' ? 'Likes' : 'Following'}
                                    </div>
                                </div>
                            </div>

                            {/* Comparison Section */}
                            {myStats && (
                                <div style={{
                                    padding: '20px',
                                    background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
                                    borderRadius: '12px',
                                    border: '1px solid #e5e7eb'
                                }}>
                                    <h5 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '16px' }}>
                                        📊 VS Your {platform.charAt(0).toUpperCase() + platform.slice(1)} Stats
                                    </h5>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {/* Followers Comparison */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '14px', color: '#6b7280' }}>Followers</span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <span style={{ fontSize: '14px', fontWeight: '600' }}>
                                                    You: {formatNumber(myStats.followers)}
                                                </span>
                                                <span style={{ fontSize: '14px', color: '#6b7280' }}>vs</span>
                                                <span style={{ fontSize: '14px', fontWeight: '600' }}>
                                                    Them: {formatNumber(stats.followers)}
                                                </span>
                                                {(() => {
                                                    const comp = getComparison(myStats.followers, stats.followers);
                                                    if (!comp) return null;
                                                    return (
                                                        <span style={{
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: comp.winning ? '#10b981' : '#ef4444',
                                                            background: comp.winning ? '#d1fae5' : '#fee2e2',
                                                            padding: '2px 8px',
                                                            borderRadius: '4px'
                                                        }}>
                                                            {comp.winning ? 'You lead!' : `${Math.abs(comp.diff)}% gap`}
                                                        </span>
                                                    );
                                                })()}
                                            </div>
                                        </div>

                                        {/* Posts Comparison */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '14px', color: '#6b7280' }}>
                                                {platform === 'youtube' ? 'Videos' : 'Posts'}
                                            </span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <span style={{ fontSize: '14px', fontWeight: '600' }}>
                                                    You: {formatNumber(myStats.posts)}
                                                </span>
                                                <span style={{ fontSize: '14px', color: '#6b7280' }}>vs</span>
                                                <span style={{ fontSize: '14px', fontWeight: '600' }}>
                                                    Them: {formatNumber(stats.posts)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* No connected account message */}
                            {!myStats && (
                                <div style={{
                                    padding: '16px',
                                    background: '#fefce8',
                                    border: '1px solid #fef08a',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    color: '#854d0e'
                                }}>
                                    <i className="fa-solid fa-lightbulb" style={{ marginRight: '8px' }}></i>
                                    Connect your {platform} account in My Social to see comparison stats!
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
