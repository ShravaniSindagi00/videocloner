'use client';

import { useState } from 'react';

export default function TagOptimizationCard({ video, tags = [], recommendations = [] }) {
    const [expanded, setExpanded] = useState(false);

    // Mock strength calculation
    const getTagStrength = (tag) => {
        const len = tag.length;
        // Mock logic: randomly assign scores for demo based on length
        if (len % 3 === 0) return { score: 62, label: 'High', color: '#16a34a', bg: '#052e16', text: '#4ade80' }; // Greenish
        if (len % 2 === 0) return { score: 49, label: 'Med', color: '#ca8a04', bg: '#422006', text: '#facc15' }; // Yellowish
        return { score: 29, label: 'Low', color: '#dc2626', bg: '#450a0a', text: '#f87171' }; // Reddish
    };

    // Combine tags and recommendations for a fuller list if needed
    const allTags = [...tags, ...recommendations];
    // Remove duplicates
    const uniqueTags = [...new Set(allTags)];

    // Logic: If collapsed, show max 5. If expanded, show all.
    const displayedTags = expanded ? uniqueTags : uniqueTags.slice(0, 5);
    const hiddenCount = uniqueTags.length - 5;

    return (
        <div style={{
            background: 'white',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            padding: '24px',
            marginBottom: '24px',
            color: '#1e293b'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Add Missing Tags</h3>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>• 1h ago</span>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <i className="fa-regular fa-message" style={{ color: '#94a3b8', cursor: 'pointer' }}></i>
                    <i className="fa-solid fa-xmark" style={{ color: '#94a3b8', cursor: 'pointer' }}></i>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                {/* Left: Video Info */}
                <div style={{ width: '280px', flexShrink: 0 }}>
                    <img
                        src={video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url}
                        alt={video.snippet?.title}
                        style={{ width: '100%', borderRadius: '12px', marginBottom: '12px', objectFit: 'cover', aspectRatio: '16/9' }}
                    />
                    <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#334155', lineHeight: '1.4' }}>
                        {video.snippet?.title}
                    </h4>
                </div>

                {/* Right: Tags */}
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                        {displayedTags.map((tag, idx) => {
                            // Mock scoring for demo
                            const len = tag.length;
                            const score = (len * 7) % 100;
                            // Ensure realistic strict scoring
                            const adjustedScore = score < 30 ? score + 30 : score;

                            const color = adjustedScore >= 60 ? '#10b981' : (adjustedScore >= 40 ? '#facc15' : '#ef4444');

                            return (
                                <div key={idx} style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    background: '#f8fafc',
                                    border: '1px solid #cbd5e1',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    color: '#475569',
                                    gap: '8px'
                                }}>
                                    <span style={{
                                        color: color,
                                        fontWeight: '700',
                                        minWidth: '16px'
                                    }}>
                                        {adjustedScore}
                                    </span>
                                    <span>{tag}</span>
                                    <i className="fa-solid fa-xmark" style={{ color: '#94a3b8', fontSize: '11px', cursor: 'pointer', marginLeft: '4px' }}></i>
                                </div>
                            );
                        })}
                        {!expanded && hiddenCount > 0 && (
                            <div style={{
                                background: '#f1f5f9',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                color: '#64748b',
                                fontSize: '13px',
                                display: 'flex',
                                alignItems: 'center'
                            }}>
                                +{hiddenCount} more
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                {(uniqueTags.length > 5) && (
                    <button
                        onClick={() => setExpanded(!expanded)}
                        style={{
                            flex: 1,
                            background: '#f1f5f9',
                            border: 'none',
                            color: '#475569',
                            padding: '12px',
                            borderRadius: '99px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                        }}
                    >
                        {expanded ? (
                            <>Show less <i className="fa-solid fa-chevron-up"></i></>
                        ) : (
                            <>Show more ({hiddenCount}) <i className="fa-solid fa-chevron-down"></i></>
                        )}
                    </button>
                )}

                <button style={{
                    flex: 1,
                    background: '#2563eb',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '99px',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: 'pointer'
                }}>
                    Publish tags
                </button>
            </div>
        </div>
    );
}
