'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ResearchResults({ data, loading }) {
    const [activeTab, setActiveTab] = useState('overview');
    const router = useRouter();

    const handleVideoClick = (videoId) => {
        router.push(`/video/${videoId}?platform=youtube`);
    };

    if (loading) {
        return (
            <div style={{ padding: '60px', textAlign: 'center' }}>
                <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid #f3f4f6', borderTopColor: '#2563eb', borderRadius: '50%', margin: '0 auto 16px' }}></div>
                <p style={{ color: '#6b7280', fontWeight: '600' }}>Analyzing market data...</p>
                <style jsx>{`
                    @keyframes spin { to { transform: rotate(360deg); } }
                    .animate-spin { animation: spin 1s linear infinite; }
                `}</style>
            </div>
        );
    }

    if (!data) return null;

    const renderOverview = () => {
        const matchColor = data.audienceMatch > 70 ? '#22c55e' : (data.audienceMatch > 40 ? '#f59e0b' : '#ef4444');
        const isLowMatch = data.audienceMatch < 40;

        // Mock titles based on keyword
        const suggestedTitles = [
            { title: `${data.keyword}: The Complete 2025 Guide`, score: 98, reason: 'High velocity potential' },
            { title: `I tried every ${data.keyword} so you don't have to`, score: 94, reason: 'Strong curiosity gap' },
            { title: `Why most people fail at ${data.keyword} (and how to fix it)`, score: 91, reason: 'Strong negative hook' }
        ];

        return (
            <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '32px', animation: 'fadeIn 0.3s ease-out' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Audience Match Widget */}
                    <div style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #f1f5f9', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '20px' }}>Audience Match</h4>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                            <div style={{ position: 'relative', width: '120px', height: '120px' }}>
                                <svg viewBox="0 0 36 36" style={{ width: '120px', height: '120px', transform: 'rotate(-90deg)' }}>
                                    <circle cx="18" cy="18" r="16" fill="none" stroke="#f1f5f9" strokeWidth="3" />
                                    <circle cx="18" cy="18" r="16" fill="none" stroke={matchColor} strokeWidth="3" strokeDasharray={`${data.audienceMatch}, 100`} />
                                </svg>
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: '800', color: '#111827' }}>
                                    {data.audienceMatch}%
                                </div>
                            </div>
                        </div>
                        {isLowMatch && (
                            <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', padding: '12px', borderRadius: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <i className="fa-solid fa-circle-exclamation" style={{ color: '#ef4444' }}></i>
                                <span style={{ fontSize: '12px', color: '#991b1b', fontWeight: '600' }}>Low Audience Match</span>
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                    {/* Top Videos */}
                    <div>
                        <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Top Performing Videos</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                            {data.videos.slice(0, 3).map(v => (
                                <div
                                    key={v.id}
                                    onClick={() => handleVideoClick(v.id)}
                                    style={{
                                        borderRadius: '16px',
                                        overflow: 'hidden',
                                        border: '1px solid #f1f5f9',
                                        background: 'white',
                                        cursor: 'pointer',
                                        transition: 'transform 0.2s, box-shadow 0.2s'
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                        e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.04)';
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    <div style={{ position: 'relative', aspectRatio: '16/9' }}>
                                        <img src={v.thumbnail} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <div style={{ position: 'absolute', top: '8px', left: '8px' }}>
                                            <span style={{ background: '#ef4444', color: 'white', padding: '4px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: '900' }}>{Math.round(v.multiplier)}x</span>
                                        </div>
                                    </div>
                                    <div style={{ padding: '12px' }}>
                                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#111827', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '36px', marginBottom: '8px' }}>{v.title}</div>
                                        <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: '600' }}>{v.views.toLocaleString()} views • {Math.round(v.views / 24).toLocaleString()} VPH</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Suggested Titles */}
                    <div>
                        <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Suggested Titles</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {suggestedTitles.map((t, i) => (
                                <div key={i} style={{ background: 'white', padding: '16px 20px', borderRadius: '16px', border: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'help' }} title={t.reason}>
                                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '14px' }}>{t.score}</div>
                                        <div style={{ fontSize: '15px', fontWeight: '600', color: '#1f2937' }}>{t.title}</div>
                                    </div>
                                    <i className="fa-solid fa-circle-question" style={{ color: '#d1d5db' }}></i>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderKeywords = () => {
        return (
            <div style={{ background: 'white', borderRadius: '24px', border: '1px solid #f1f5f9', overflow: 'hidden', animation: 'fadeIn 0.3s ease-out' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
                            <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Related Keyword</th>
                            <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Competition</th>
                            <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Volume</th>
                            <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Overall</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.videos.slice(0, 10).map((v, i) => {
                            const score = Math.max(30, data.overallScore - (i * 3));
                            const volume = Math.round(data.medianViews * (1 - (i * 0.05)));
                            const comp = Math.min(100, Math.max(20, data.competitionScore + (i * 2)));

                            const scoreColor = score > 70 ? '#16a34a' : (score > 40 ? '#ca8a04' : '#dc2626');
                            const scoreBg = score > 70 ? '#dcfce7' : (score > 40 ? '#fef9c3' : '#fee2e2');

                            return (
                                <tr 
                                    key={i} 
                                    onClick={() => handleVideoClick(v.id)}
                                    style={{ 
                                        borderBottom: '1px solid #f1f5f9',
                                        cursor: 'pointer',
                                        transition: 'background 0.2s'
                                    }}
                                    className="hover:bg-gray-50"
                                >
                                    <td style={{ padding: '16px 24px', fontSize: '14px', fontWeight: '700', color: '#111827' }}>{v.title.split(' ').slice(0, 3).join(' ')}</td>
                                    <td style={{ padding: '16px 24px', fontSize: '14px', color: '#4b5563' }}>{comp}</td>
                                    <td style={{ padding: '16px 24px', fontSize: '14px', color: '#4b5563' }}>{volume.toLocaleString()}</td>
                                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                                        <span style={{ background: scoreBg, color: scoreColor, padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}>{score}</span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    };

    const renderOutliers = () => {
        const outliers = data.videos.filter(v => v.isOutlier).sort((a, b) => b.multiplier - a.multiplier);

        return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
                {outliers.map(v => (
                    <div
                        key={v.id}
                        onClick={() => handleVideoClick(v.id)}
                        style={{
                            background: 'white',
                            borderRadius: '24px',
                            overflow: 'hidden',
                            border: '1px solid #f1f5f9',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                            cursor: 'pointer',
                            transition: 'transform 0.2s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                        <div style={{ position: 'relative', aspectRatio: '16/9' }}>
                            <img src={v.thumbnail} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', gap: '6px' }}>
                                <span style={{ background: '#dc2626', color: 'white', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '900', boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)' }}>
                                    {v.multiplier}x
                                </span>
                                <span style={{ background: '#2563eb', color: 'white', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '900' }}>
                                    {Math.round(v.views / 24).toLocaleString()} VPH
                                </span>
                            </div>
                        </div>
                        <div style={{ padding: '20px' }}>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827', lineHeight: '1.5', marginBottom: '12px', height: '42px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical' }}>
                                {v.title}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>{v.channel}</div>
                                <div style={{ fontSize: '12px', color: '#94a3b8' }}>{v.views.toLocaleString()} views</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div style={{ marginTop: '48px' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', background: '#f1f5f9', padding: '6px', borderRadius: '14px', width: 'fit-content' }}>
                <button onClick={() => setActiveTab('overview')} style={{ padding: '8px 24px', borderRadius: '10px', border: 'none', background: activeTab === 'overview' ? 'white' : 'transparent', color: activeTab === 'overview' ? '#111827' : '#64748b', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: activeTab === 'overview' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', transition: 'all 0.2s' }}>Results</button>
                <button onClick={() => setActiveTab('keywords')} style={{ padding: '8px 24px', borderRadius: '10px', border: 'none', background: activeTab === 'keywords' ? 'white' : 'transparent', color: activeTab === 'keywords' ? '#111827' : '#64748b', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: activeTab === 'keywords' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', transition: 'all 0.2s' }}>Keywords</button>
                <button onClick={() => setActiveTab('outliers')} style={{ padding: '8px 24px', borderRadius: '10px', border: 'none', background: activeTab === 'outliers' ? 'white' : 'transparent', color: activeTab === 'outliers' ? '#111827' : '#64748b', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: activeTab === 'outliers' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', transition: 'all 0.2s' }}>Outliers</button>
            </div>

            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'keywords' && renderKeywords()}
            {activeTab === 'outliers' && renderOutliers()}

            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
