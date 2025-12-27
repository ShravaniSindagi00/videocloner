'use client';

import { useState, useEffect, useMemo } from 'react';
import { Scheduling } from '@/lib/scheduling';

/**
 * BestTimesWidget - Inline component showing best posting times
 * Used in Draft sections to recommend optimal scheduling
 */
export default function BestTimesWidget({ platform = 'youtube', onSelectTime, compact = false }) {
    const [insights, setInsights] = useState(null);
    const [showAll, setShowAll] = useState(false);

    useEffect(() => {
        const data = Scheduling.getSchedulingInsights(platform);
        setInsights(data);
    }, [platform]);

    if (!insights) return null;

    const displaySlots = showAll ? insights.topSlots : insights.topSlots.slice(0, 3);

    if (compact) {
        return (
            <div style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '8px',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <i className="fa-solid fa-clock" style={{ color: '#16a34a', fontSize: '16px' }}></i>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#166534', fontWeight: '600' }}>
                        Best Time to Post
                    </div>
                    <div style={{ fontSize: '14px', color: '#166534' }}>
                        {insights.nextRecommended?.displayDate || 'Analyzing...'}
                    </div>
                </div>
                {onSelectTime && insights.nextRecommended && (
                    <button
                        onClick={() => onSelectTime(insights.nextRecommended)}
                        style={{
                            background: '#16a34a',
                            color: 'white',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            border: 'none',
                            cursor: 'pointer'
                        }}
                    >
                        Use This
                    </button>
                )}
            </div>
        );
    }

    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '20px'
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px'
            }}>
                <h3 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#111827',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    margin: 0
                }}>
                    <i className="fa-solid fa-clock" style={{ color: '#10b981' }}></i>
                    Best Times to Post
                </h3>
                {!insights.hasData && (
                    <span style={{
                        fontSize: '10px',
                        color: '#f59e0b',
                        background: '#fef3c7',
                        padding: '2px 8px',
                        borderRadius: '4px'
                    }}>
                        Using defaults
                    </span>
                )}
            </div>

            {/* Next Recommended */}
            {insights.nextRecommended && (
                <div
                    style={{
                        background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                        border: '1px solid #a7f3d0',
                        borderRadius: '10px',
                        padding: '16px',
                        marginBottom: '16px',
                        cursor: onSelectTime ? 'pointer' : 'default',
                        transition: 'transform 0.2s'
                    }}
                    onClick={() => onSelectTime && onSelectTime(insights.nextRecommended)}
                    onMouseEnter={(e) => {
                        if (onSelectTime) e.currentTarget.style.transform = 'scale(1.02)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                    }}
                >
                    <div style={{
                        fontSize: '11px',
                        color: '#166534',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        marginBottom: '4px'
                    }}>
                        <i className="fa-solid fa-star" style={{ marginRight: '4px' }}></i>
                        Recommended
                    </div>
                    <div style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        color: '#15803d'
                    }}>
                        {insights.nextRecommended.displayDate}
                    </div>
                    {onSelectTime && (
                        <div style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>
                            Click to schedule
                        </div>
                    )}
                </div>
            )}

            {/* Other Best Times */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {displaySlots.map((slot, idx) => (
                    <div
                        key={`${slot.day}-${slot.hour}`}
                        onClick={() => onSelectTime && onSelectTime(slot)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 12px',
                            background: '#f9fafb',
                            borderRadius: '8px',
                            cursor: onSelectTime ? 'pointer' : 'default',
                            transition: 'background 0.15s'
                        }}
                        onMouseEnter={(e) => {
                            if (onSelectTime) e.currentTarget.style.background = '#f3f4f6';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#f9fafb';
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                background: idx === 0 ? '#fef3c7' : idx === 1 ? '#e5e7eb' : '#fae8d8',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10px',
                                fontWeight: '700',
                                color: idx === 0 ? '#92400e' : idx === 1 ? '#374151' : '#9a3412'
                            }}>
                                {idx + 1}
                            </div>
                            <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                {slot.label}
                            </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {/* Score indicator */}
                            <div style={{
                                width: '50px',
                                height: '6px',
                                background: '#e5e7eb',
                                borderRadius: '3px',
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    width: `${Math.min(100, slot.score)}%`,
                                    height: '100%',
                                    background: slot.score > 80 ? '#10b981' : slot.score > 50 ? '#f59e0b' : '#6b7280',
                                    borderRadius: '3px'
                                }}></div>
                            </div>
                            {slot.isDefault && (
                                <span style={{ fontSize: '10px', color: '#9ca3af' }}>default</span>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {insights.topSlots.length > 3 && (
                <button
                    onClick={() => setShowAll(!showAll)}
                    style={{
                        width: '100%',
                        marginTop: '12px',
                        padding: '8px',
                        background: 'transparent',
                        border: 'none',
                        color: '#6b7280',
                        fontSize: '12px',
                        cursor: 'pointer'
                    }}
                >
                    {showAll ? 'Show less' : `Show ${insights.topSlots.length - 3} more`}
                </button>
            )}

            {/* Last Updated Info */}
            {insights.hasData && insights.lastUpdated && (
                <div style={{
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid #f3f4f6',
                    fontSize: '11px',
                    color: '#9ca3af',
                    textAlign: 'center'
                }}>
                    Based on your content performance • Updated {formatTimeAgo(insights.lastUpdated)}
                </div>
            )}
        </div>
    );
}

// Helper to format relative time
function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}
