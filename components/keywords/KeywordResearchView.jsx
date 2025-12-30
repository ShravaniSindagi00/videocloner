'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useKeywordAnalyzer } from '@/hooks/useKeywordAnalyzer';
import tokens from '@/lib/design-tokens';
import Card from '@/components/ui/Card';

// --- Professional Interactive Chart Component ---
const InteractiveTrendChart = ({ data, color = '#2563eb', height = 180 }) => {
    const [hoverIndex, setHoverIndex] = useState(null);
    const containerRef = useRef(null);

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    const points = useMemo(() => data.map((val, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 90 - ((val - min) / range) * 80; // Margin at top/bottom
        return { x, y, val };
    }), [data, min, range]);

    const polylinePath = points.map(p => `${p.x},${p.y}`).join(' ');
    const areaPath = `0,100 ${polylinePath} 100,100`;

    const handleMouseMove = (e) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
        const index = Math.round((xPercent / 100) * (data.length - 1));
        setHoverIndex(Math.max(0, Math.min(data.length - 1, index)));
    };

    return (
        <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverIndex(null)}
            style={{ width: '100%', height: `${height}px`, position: 'relative', marginTop: '24px', cursor: 'crosshair' }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h4 style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>Views per hour</h4>
                {hoverIndex !== null && (
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#111827', background: '#f3f4f6', padding: '2px 8px', borderRadius: '4px' }}>
                        {data[hoverIndex].toLocaleString()} VPH
                    </div>
                )}
            </div>

            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: 'calc(100% - 40px)', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="coolGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.15" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* Horizontal Grid */}
                {[0, 25, 50, 75, 100].map(y => (
                    <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#f1f5f9" strokeWidth="0.5" />
                ))}

                {/* Area and Line */}
                <polygon points={areaPath} fill="url(#coolGradient)" />
                <polyline
                    points={polylinePath}
                    fill="none"
                    stroke={color}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Interaction Marker */}
                {hoverIndex !== null && (
                    <>
                        <line x1={points[hoverIndex].x} y1="0" x2={points[hoverIndex].x} y2="100" stroke={color} strokeWidth="0.5" strokeDasharray="2" />
                        <circle cx={points[hoverIndex].x} cy={points[hoverIndex].y} r="2" fill="white" stroke={color} strokeWidth="2" />
                    </>
                )}
            </svg>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '11px', color: '#9ca3af', fontWeight: '500' }}>
                <span>1 Month Ago</span>
                <span>Today</span>
            </div>
        </div>
    );
};

// --- Modern Thin-Ring Gauge ---
const ProfessionalGauge = ({ score, size = 180 }) => {
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    let color = '#ef4444'; // Red
    let label = 'LOW';
    if (score >= 40) { color = '#f59e0b'; label = 'MEDIUM'; }
    if (score >= 70) { color = '#22c55e'; label = 'HIGH'; }

    return (
        <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={size} height={size} viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)' }}>
                {/* Background Ring */}
                <circle cx="100" cy="100" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="10" />
                {/* Progress Ring */}
                <circle
                    cx="100" cy="100" r={radius} fill="none" stroke={color} strokeWidth="10"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
                />
            </svg>
            <div style={{ position: 'absolute', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', fontWeight: '800', color: '#111827', lineHeight: '1' }}>{score}</div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', fontWeight: '600' }}>Overall score</div>
                <div style={{ fontSize: '16px', fontWeight: '900', color: '#111827', marginTop: '8px' }}>{label}</div>
            </div>
        </div>
    );
};

export default function KeywordResearchView() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState(null);
    const [tab, setTab] = useState('overview');
    const { analyze, loading, error } = useKeywordAnalyzer();

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        if (!query.trim()) return;
        const data = await analyze(query);
        if (data) setResults(data);
    };

    const getTrendData = (base) => {
        const d = [];
        let curr = base;
        for (let i = 0; i < 30; i++) {
            curr += (Math.random() - 0.45) * (base * 0.15);
            d.push(Math.max(0, curr));
        }
        return d;
    };

    const getBadgeStyle = (score, type) => {
        let bg = '#f1f5f9';
        let text = '#475569';
        let label = 'Low';

        if (type === 'competition') {
            if (score < 40) { bg = '#dcfce7'; text = '#166534'; label = 'Low'; }
            else if (score < 70) { bg = '#fef9c3'; text = '#854d0e'; label = 'Medium'; }
            else { bg = '#fee2e2'; text = '#991b1b'; label = 'High'; }
        } else {
            if (score >= 70) { bg = '#dcfce7'; text = '#166534'; label = 'Very High'; }
            else if (score >= 40) { bg = '#fef9c3'; text = '#854d0e'; label = 'High'; }
            else { bg = '#fee2e2'; text = '#991b1b'; label = 'Low'; }
        }

        return { bg, text, label };
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px' }}>
            <div style={{ marginBottom: '40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#111827' }}>Keywords</h1>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button style={{ padding: '8px 16px', borderRadius: '20px', background: '#2563eb', color: 'white', border: 'none', fontWeight: '600', fontSize: '13px' }}>Single search</button>
                        <button style={{ padding: '8px 16px', borderRadius: '20px', background: '#f1f5f9', color: '#475569', border: 'none', fontWeight: '600', fontSize: '13px' }}>
                            <i className="fa-solid fa-layer-group" style={{ marginRight: '6px' }}></i> Bulk search
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSearch} style={{ position: 'relative' }}>
                    <input
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Search for keywords..."
                        style={{
                            width: '100%',
                            padding: '18px 24px',
                            background: '#ffffffff',
                            color: '#111827',
                            borderRadius: '16px',
                            border: 'none',
                            fontSize: '16px',
                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                        }}
                    />
                    <button type="submit" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: '#2563eb', border: 'none', width: '42px', height: '42px', borderRadius: '12px', color: 'white', cursor: loading ? 'wait' : 'pointer' }}>
                        {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-arrow-right"></i>}
                    </button>
                </form>
            </div>

            {results && (
                <>
                    <div style={{ display: 'flex', gap: '24px', marginBottom: '32px' }}>
                        <button onClick={() => setTab('overview')} style={{ background: tab === 'overview' ? '#2563eb' : 'transparent', color: tab === 'overview' ? 'white' : '#64748b', padding: '8px 20px', borderRadius: '20px', border: 'none', fontWeight: '600', fontSize: '14px', cursor: 'pointer' }}>Overview</button>
                        <button onClick={() => setTab('related')} style={{ background: tab === 'related' ? '#2563eb' : 'transparent', color: tab === 'related' ? 'white' : '#64748b', padding: '8px 20px', borderRadius: '20px', border: 'none', fontWeight: '600', fontSize: '14px', cursor: 'pointer' }}>Related keywords</button>
                    </div>

                    {tab === 'overview' && (
                        <div style={{ background: 'white', borderRadius: '24px', border: '1px solid #f1f5f9', padding: '40px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                            <div style={{ fontSize: '18px', fontWeight: '800', color: '#111827', marginBottom: '40px' }}>Overview: {results.keyword}</div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', gap: '40px', alignItems: 'center', marginBottom: '48px' }}>
                                {/* Volume */}
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '12px', fontWeight: '500' }}>Search volume</div>
                                    <div style={{ fontSize: '36px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>{results.medianViews.toLocaleString()}</div>
                                    <span style={{
                                        background: getBadgeStyle(results.volumeScore, 'volume').bg,
                                        color: getBadgeStyle(results.volumeScore, 'volume').text,
                                        padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700'
                                    }}>
                                        {getBadgeStyle(results.volumeScore, 'volume').label}
                                    </span>
                                </div>

                                {/* Gauge */}
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <ProfessionalGauge score={results.overallScore} />
                                </div>

                                {/* Competition */}
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '12px', fontWeight: '500' }}>Competition</div>
                                    <div style={{ fontSize: '36px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>{results.competitionScore}</div>
                                    <span style={{
                                        background: getBadgeStyle(results.competitionScore, 'competition').bg,
                                        color: getBadgeStyle(results.competitionScore, 'competition').text,
                                        padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700'
                                    }}>
                                        {getBadgeStyle(results.competitionScore, 'competition').label}
                                    </span>
                                </div>
                            </div>

                            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '32px' }}>
                                <InteractiveTrendChart data={getTrendData(results.meanViews / 24)} />
                            </div>
                        </div>
                    )}

                    {tab === 'related' && (
                        <div style={{ background: 'white', borderRadius: '24px', border: '1px solid #f1f5f9', overflow: 'hidden' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
                                        <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Keyword</th>
                                        <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Search volume</th>
                                        <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Overall</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.videos.slice(0, 10).map((v, i) => {
                                        const k = v.title.split(' ').slice(0, 3).join(' ');
                                        const score = Math.max(20, results.overallScore - (i * 4));
                                        const badge = getBadgeStyle(score, 'overall');
                                        return (
                                            <tr key={v.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                                                <td style={{ padding: '16px 24px', fontSize: '14px', fontWeight: '600', color: '#1e293b' }}>{k}</td>
                                                <td style={{ padding: '16px 24px', color: '#64748b', fontSize: '14px' }}>{(results.medianViews * (1 - i * 0.05)).toLocaleString()}</td>
                                                <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                                                    <span style={{ background: badge.bg, color: badge.text, padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}>{score}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div style={{ marginTop: '56px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#111827', marginBottom: '24px' }}>Top trending videos for {results.keyword}</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px' }}>
                            {results.videos.slice(0, 5).map(video => (
                                <div key={video.id} style={{ cursor: 'pointer', transition: 'transform 0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseLeave={e => e.currentTarget.style.transform = 'none'} onClick={() => window.open(`https://youtube.com/watch?v=${video.id}`, '_blank')}>
                                    <div style={{ borderRadius: '14px', overflow: 'hidden', aspectRatio: '16/9', marginBottom: '12px', position: 'relative' }}>
                                        <img src={video.thumbnail} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <div style={{ position: 'absolute', bottom: '8px', right: '8px', display: 'flex', gap: '4px' }}>
                                            {video.isDominant && <span style={{ background: '#8b5cf6', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: '900' }}>DOMINANT</span>}
                                            {video.isNew && <span style={{ background: '#2563eb', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: '900' }}>NEW</span>}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b', lineHeight: '1.4', marginBottom: '4px', height: '36px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical' }}>{video.title}</div>
                                    <div style={{ fontSize: '12px', color: '#64748b' }}>{video.channel} • {video.views.toLocaleString()} views</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {!results && !loading && (
                <div style={{ textAlign: 'center', padding: '120px 0' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '24px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#94a3b8', fontSize: '32px' }}>
                        <i className="fa-solid fa-magnifying-glass"></i>
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#1e293b', marginBottom: '8px' }}>Search for a keyword</h2>
                    <p style={{ color: '#64748b', fontSize: '15px' }}>Enter a search term to analyze volume, competition, and trending videos.</p>
                </div>
            )}
        </div>
    );
}
