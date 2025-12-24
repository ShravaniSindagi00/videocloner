'use client';

import { useState } from 'react';

export default function NewsjackingRadar({ onTopicClick }) {
    const [trends] = useState([
        { id: 1, topic: 'AI Wearables', velocity: 450, volume: 'High', sentiment: 'Mixed' },
        { id: 2, topic: 'GPT-5 Rumors', velocity: 320, volume: 'Med', sentiment: 'Positive' },
        { id: 3, topic: 'Creator Economy 2.0', velocity: 180, volume: 'Low', sentiment: 'Neutral' },
        { id: 4, topic: 'Shorts vs Reels', velocity: 125, volume: 'High', sentiment: 'Controversial' },
    ]);

    return (
        <div
            style={{
                width: '100%',
                maxWidth: 768,
                margin: '0 auto 40px',
                overflow: 'hidden'
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 12
                }}
            >
                <span
                    style={{
                        backgroundColor: '#ef4444',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 4,
                        animation: 'pulse 1.5s infinite'
                    }}
                >
                    LIVE
                </span>

                <h3
                    style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#6b7280',
                        letterSpacing: 1.5,
                        textTransform: 'uppercase'
                    }}
                >
                    Newsjacking Radar
                </h3>
            </div>

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: 12
                }}
            >
                {trends.map((trend) => (
                    <button
                        key={trend.id}
                        onClick={() => onTopicClick(trend.topic)}
                        style={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #f3f4f6',
                            padding: 12,
                            borderRadius: 10,
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            textAlign: 'left',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.boxShadow = '0 6px 14px rgba(0,0,0,0.08)';
                            e.currentTarget.style.borderColor = '#fecaca';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                            e.currentTarget.style.borderColor = '#f3f4f6';
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                marginBottom: 4
                            }}
                        >
                            <span
                                style={{
                                    fontSize: 12,
                                    color: '#9ca3af',
                                    fontWeight: 500
                                }}
                            >
                                #{trend.id}
                            </span>

                            <span
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: '#16a34a',
                                    backgroundColor: '#dcfce7',
                                    padding: '2px 6px',
                                    borderRadius: 6
                                }}
                            >
                                <i className="fa-solid fa-arrow-trend-up"></i>
                                {trend.velocity}%
                            </span>
                        </div>

                        <h4
                            style={{
                                fontSize: 14,
                                fontWeight: 700,
                                color: '#1f2937',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                            }}
                        >
                            {trend.topic}
                        </h4>

                        <div
                            style={{
                                marginTop: 4,
                                fontSize: 10,
                                color: '#9ca3af',
                                display: 'flex',
                                gap: 6
                            }}
                        >
                            <span>Vol: {trend.volume}</span>
                            <span>•</span>
                            <span>{trend.sentiment}</span>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}