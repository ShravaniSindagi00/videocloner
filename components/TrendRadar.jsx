'use client';

import { useState, useEffect } from 'react';
import { Input, Dropdown } from './ui/Input';

const COMMON_NICHES = [
    'Lifestyle', 'Technology', 'Gamer', 'Finance', 'Fashion',
    'Fitness', 'Cooking', 'Travel', 'Business', 'Beauty'
];

const LOCATIONS = [
    { name: 'United States', code: 'US' },
    { name: 'United Arab Emirates', code: 'AE' },
    { name: 'Dubai, UAE', code: 'AE-DU' },
    { name: 'Saudi Arabia', code: 'SA' },
    { name: 'New York, US', code: 'US-NY' },
    { name: 'Los Angeles, US', code: 'US-CA' },
    { name: 'United Kingdom', code: 'GB' },
    { name: 'London, GB', code: 'GB-LND' },
    { name: 'Canada', code: 'CA' },
    { name: 'Australia', code: 'AU' },
    { name: 'India', code: 'IN' }
];


export default function TrendRadar() {
    const [trends, setTrends] = useState([]);
    const [loading, setLoading] = useState(true);
    const [niche, setNiche] = useState('Lifestyle');
    const [location, setLocation] = useState('US');
    const [customNiche, setCustomNiche] = useState('');

    const fetchTrends = async () => {
        setLoading(true);
        try {
            const activeNiche = customNiche || niche;
            const res = await fetch(`/api/trend-radar?niche=${encodeURIComponent(activeNiche)}&location=${location}`);
            const data = await res.json();
            if (data.trends) {
                setTrends(data.trends);
            }
        } catch (error) {
            console.error('Failed to fetch trends:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTrends();
    }, [niche, location]);

    const handleCustomNicheSubmit = (e) => {
        e.preventDefault();
        if (customNiche) fetchTrends();
    };

    const nicheOptions = [
        ...COMMON_NICHES.map(n => ({ value: n, label: n })),
        { value: 'Custom', label: 'Custom...' }
    ];

    const locationOptions = LOCATIONS.map(loc => ({ value: loc.code, label: loc.name }));

    const getTrendColor = (trend) => {
        const t = trend?.toLowerCase() || '';
        if (t.includes('viral') || t.includes('breakout')) return { bg: '#fee2e2', text: '#dc2626', border: '#fecaca' };
        if (t.includes('rising')) return { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' };
        return { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' };
    };

    const getTrendIcon = (trend) => {
        const t = trend?.toLowerCase() || '';
        if (t.includes('viral') || t.includes('breakout')) return 'fa-fire';
        if (t.includes('rising')) return 'fa-arrow-trend-up';
        return 'fa-bolt';
    };

    const getPlatformIcon = (platform) => {
        switch (platform) {
            case 'youtube': return <i className="fa-brands fa-youtube"></i>;
            case 'tiktok': return <i className="fa-brands fa-tiktok"></i>;
            case 'instagram': return <i className="fa-brands fa-instagram"></i>;
            case 'google': return <i className="fa-brands fa-google"></i>;
            default: return <i className="fa-solid fa-hashtag"></i>;
        }
    };

    const getPlatformStyles = (platform) => {
        switch (platform) {
            case 'youtube': return { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' };
            case 'tiktok': return { bg: '#f3f4f6', text: '#1f2937', border: '#e5e7eb' };
            case 'instagram': return { bg: '#fce7f3', text: '#be185d', border: '#fbcfe8' };
            case 'google': return { bg: '#dbeafe', text: '#1e40af', border: '#bfdbfe' };
            default: return { bg: '#f3f4f6', text: '#4b5563', border: '#e5e7eb' };
        }
    };

    return (
        <div className="trend-radar-container">
            {/* Header Section */}
            <div className="trend-radar-header">
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                        Trend Radar
                    </h1>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        Real-time trending hashtags & topics in your niche
                    </p>
                </div>

                <div className="trend-radar-controls">
                    <div style={{ minWidth: '180px' }}>
                        <Dropdown
                            options={nicheOptions}
                            value={niche}
                            onChange={(val) => {
                                setNiche(val);
                                if (val !== 'Custom') setCustomNiche('');
                            }}
                        />
                    </div>

                    <div style={{ minWidth: '200px' }}>
                        <Dropdown
                            options={locationOptions}
                            value={location}
                            onChange={setLocation}
                        />
                    </div>

                    <button
                        onClick={fetchTrends}
                        disabled={loading}
                        style={{
                            padding: '10px 16px',
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            color: '#374151',
                            transition: 'all 0.2s',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            height: '42px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`}></i>
                    </button>
                </div>
            </div>

            {/* Custom Niche Input */}
            {niche === 'Custom' && (
                <div style={{
                    background: '#eff6ff',
                    padding: '24px',
                    borderRadius: '12px',
                    border: '1px solid #dbeafe',
                    display: 'flex',
                    justifyContent: 'center',
                    marginBottom: '32px'
                }}>
                    <form onSubmit={handleCustomNicheSubmit} style={{ display: 'flex', gap: '12px', width: '100%', maxWidth: '500px' }}>
                        <Input
                            placeholder="Enter specific niche (e.g. AI SaaS, Keto Diet)"
                            value={customNiche}
                            onChange={(e) => setCustomNiche(e.target.value)}
                            fullWidth
                            icon="fa-solid fa-search"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                padding: '0 24px',
                                background: '#2563eb',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            Search Trends
                        </button>
                    </form>
                </div>
            )}

            {/* Content Table */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '80px 0', color: '#6b7280' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '32px', marginBottom: '16px' }}></i>
                    <p>Scanning global trends...</p>
                </div>
            ) : (
                <div className="trend-table-wrapper">
                    {trends.length > 0 ? (
                        <>
                        <table className="trend-table">
                            <thead>
                                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trend / Topic</th>
                                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Platform</th>
                                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Volume</th>
                                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
                                    <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trends.map((trend, idx) => {
                                    const trendStyle = getTrendColor(trend.trend);
                                    const platformStyle = getPlatformStyles(trend.platform);

                                    return (
                                        <tr
                                            key={idx}
                                            style={{
                                                borderBottom: idx < trends.length - 1 ? '1px solid #f3f4f6' : 'none',
                                                transition: 'background-color 0.15s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                        >
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <div style={{
                                                        width: '40px',
                                                        height: '40px',
                                                        borderRadius: '8px',
                                                        background: '#f3f4f6',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: '#6b7280',
                                                        fontSize: '18px'
                                                    }}>
                                                        <i className="fa-solid fa-hashtag"></i>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
                                                            {trend.tag}
                                                        </div>
                                                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                                            Trending in {niche === 'Custom' ? customNiche : niche}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    padding: '6px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    background: platformStyle.bg,
                                                    color: platformStyle.text,
                                                    border: `1px solid ${platformStyle.border}`
                                                }}>
                                                    {getPlatformIcon(trend.platform)}
                                                    <span style={{ textTransform: 'capitalize' }}>{trend.platform}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px', fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                                                {trend.volume}
                                                <span style={{ fontSize: '12px', color: '#9ca3af', marginLeft: '4px' }}>searches</span>
                                            </td>
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '4px 10px',
                                                    borderRadius: '99px',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.025em',
                                                    background: trendStyle.bg,
                                                    color: trendStyle.text,
                                                    border: `1px solid ${trendStyle.border}`
                                                }}>
                                                    <i className={`fa-solid ${getTrendIcon(trend.trend)}`} style={{ fontSize: '11px' }}></i>
                                                    {trend.trend}
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                                                <button
                                                    style={{
                                                        padding: '8px 16px',
                                                        background: 'white',
                                                        border: '1px solid #e5e7eb',
                                                        borderRadius: '6px',
                                                        color: '#2563eb',
                                                        fontSize: '13px',
                                                        fontWeight: '600',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '8px',
                                                        transition: 'all 0.15s'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.background = '#eff6ff';
                                                        e.currentTarget.style.borderColor = '#bfdbfe';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.background = 'white';
                                                        e.currentTarget.style.borderColor = '#e5e7eb';
                                                    }}
                                                >
                                                    <i className="fa-solid fa-plus"></i> Save Idea
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        {/* Mobile Card Layout */}
                        {trends.map((trend, idx) => {
                            const trendStyle = getTrendColor(trend.trend);
                            const platformStyle = getPlatformStyles(trend.platform);

                            return (
                                <div key={`mobile-${idx}`} className="trend-card">
                                    {/* Card Header */}
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
                                        <div style={{
                                            width: '48px',
                                            height: '48px',
                                            borderRadius: '8px',
                                            background: '#f3f4f6',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#6b7280',
                                            fontSize: '20px',
                                            flexShrink: 0
                                        }}>
                                            <i className="fa-solid fa-hashtag"></i>
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px', wordBreak: 'break-word' }}>
                                                {trend.tag}
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                                Trending in {niche === 'Custom' ? customNiche : niche}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Card Details */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                                        {/* Platform */}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Platform</span>
                                            <div style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                padding: '6px 12px',
                                                borderRadius: '6px',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                background: platformStyle.bg,
                                                color: platformStyle.text,
                                                border: `1px solid ${platformStyle.border}`
                                            }}>
                                                {getPlatformIcon(trend.platform)}
                                                <span style={{ textTransform: 'capitalize' }}>{trend.platform}</span>
                                            </div>
                                        </div>

                                        {/* Volume */}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Volume</span>
                                            <span style={{ fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                                                {trend.volume}
                                                <span style={{ fontSize: '12px', color: '#9ca3af', marginLeft: '4px' }}>searches</span>
                                            </span>
                                        </div>

                                        {/* Status */}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</span>
                                            <div style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                padding: '4px 10px',
                                                borderRadius: '99px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.025em',
                                                background: trendStyle.bg,
                                                color: trendStyle.text,
                                                border: `1px solid ${trendStyle.border}`
                                            }}>
                                                <i className={`fa-solid ${getTrendIcon(trend.trend)}`} style={{ fontSize: '11px' }}></i>
                                                {trend.trend}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    <button
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            background: '#2563eb',
                                            border: 'none',
                                            borderRadius: '8px',
                                            color: 'white',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            transition: 'all 0.15s',
                                            minHeight: '44px'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = '#1d4ed8'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = '#2563eb'}
                                    >
                                        <i className="fa-solid fa-plus"></i> Save Idea
                                    </button>
                                </div>
                            );
                        })}
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '80px 0' }}>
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
                                <i className="fa-solid fa-wind" style={{ fontSize: '24px', color: '#9ca3af' }}></i>
                            </div>
                            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>No trends found</h3>
                            <p style={{ color: '#6b7280', fontSize: '14px' }}>Try selecting a different niche or location.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}


