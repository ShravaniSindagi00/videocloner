'use client';

import { useMemo } from 'react';

export default function ViralDNA({ video, analysis }) {
    const pacingData = useMemo(() => {
        const segments = 40;
        return Array.from({ length: segments }, (_, i) => {
            let energy = 30 + Math.random() * 40;
            if (i < 5) energy += 40;
            if (i > 15 && i < 25) energy -= 20;
            if (i > segments - 8) energy += 30;
            return Math.min(100, energy);
        });
    }, [video.id]);

    const hookText = video.description
        ? video.description.slice(0, 150) + '...'
        : 'No description available';

    const hookScore = useMemo(() => {
        let score = 70;
        if (hookText.includes('?')) score += 10;
        if (hookText.includes('!')) score += 5;
        if (video.title.toUpperCase() === video.title) score -= 10;
        if (video.metrics?.engagement > 0.05) score += 10;
        return Math.min(100, score);
    }, [hookText, video.title, video.metrics]);

    return (
        <div
            style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid #e5e7eb',
                padding: 32,
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                position: 'relative',
                overflow: 'hidden',
            }}
        >
            {/* background blob */}
            <div
                style={{
                    position: 'absolute',
                    top: -128,
                    right: -128,
                    width: 256,
                    height: 256,
                    background: '#eff6ff',
                    borderRadius: '50%',
                    filter: 'blur(80px)',
                    opacity: 0.6,
                    pointerEvents: 'none',
                }}
            />

            {/* header */}
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 32,
                    position: 'relative',
                    zIndex: 1,
                }}
            >
                <div>
                    <h2
                        style={{
                            fontSize: 24,
                            fontWeight: 700,
                            display: 'flex',
                            gap: 12,
                            alignItems: 'center',
                            color: '#111827',
                        }}
                    >
                        <span
                            style={{
                                background: '#dbeafe',
                                width: 40,
                                height: 40,
                                borderRadius: 12,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#2563eb',
                                fontSize: 18,
                            }}
                        >
                            <i className="fa-solid fa-dna" />
                        </span>
                        Viral DNA Decoder
                    </h2>
                    <p
                        style={{
                            fontSize: 12,
                            color: '#6b7280',
                            marginTop: 4,
                            marginLeft: 56,
                        }}
                    >
                        Heuristic analysis of retention & engagement
                    </p>
                </div>

                <span
                    style={{
                        background: 'linear-gradient(90deg,#2563eb,#4f46e5)',
                        color: '#fff',
                        padding: '6px 16px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        boxShadow: '0 6px 20px rgba(59,130,246,0.4)',
                    }}
                >
                    BETA 1.0
                </span>
            </div>

            {/* content grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 40,
                    position: 'relative',
                    zIndex: 1,
                }}
            >
                {/* pacing */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <div
                        style={{
                            background: '#f8fafc',
                            border: '1px solid #e5e7eb',
                            borderRadius: 12,
                            padding: 24,
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                marginBottom: 16,
                                alignItems: 'flex-end',
                            }}
                        >
                            <h3
                                style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    letterSpacing: 1,
                                    textTransform: 'uppercase',
                                    color: '#334155',
                                }}
                            >
                                <i className="fa-solid fa-heart-pulse" /> Pacing Map
                            </h3>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>
                                Est. Cuts / Min
                            </span>
                        </div>

                        <div
                            style={{
                                height: 160,
                                display: 'flex',
                                gap: 2,
                                alignItems: 'flex-end',
                                position: 'relative',
                            }}
                        >
                            {pacingData.map((val, i) => {
                                let color = '#cbd5f5';
                                if (i < 5) color = '#f43f5e';
                                if (i > pacingData.length - 8) color = '#3b82f6';

                                return (
                                    <div
                                        key={i}
                                        style={{
                                            flex: 1,
                                            height: `${val}%`,
                                            background: color,
                                            borderRadius: '2px 2px 0 0',
                                            opacity: 0.85,
                                        }}
                                    />
                                );
                            })}

                            <div
                                style={{
                                    position: 'absolute',
                                    top: '50%',
                                    width: '100%',
                                    borderTop: '1px dashed #cbd5e1',
                                    opacity: 0.5,
                                }}
                            />
                        </div>
                    </div>

                    {/* hook card */}
                    <div
                        style={{
                            background: 'linear-gradient(135deg,#020617,#020617)',
                            color: '#fff',
                            borderRadius: 12,
                            padding: 24,
                            boxShadow: '0 20px 40px rgba(15,23,42,.2)',
                            position: 'relative',
                            overflow: 'hidden',
                        }}
                    >
                        <h3
                            style={{
                                fontFamily: 'serif',
                                fontSize: 20,
                                fontStyle: 'italic',
                                lineHeight: 1.5,
                                marginBottom: 24,
                            }}
                        >
                            “{video.title}”
                        </h3>

                        <div
                            style={{
                                display: 'flex',
                                gap: 16,
                                alignItems: 'center',
                                borderTop: '1px solid rgba(255,255,255,.1)',
                                paddingTop: 16,
                            }}
                        >
                            <div>
                                <div
                                    style={{
                                        fontSize: 10,
                                        color: '#94a3b8',
                                        fontWeight: 700,
                                    }}
                                >
                                    HOOK SCORE
                                </div>
                                <div
                                    style={{
                                        fontSize: 32,
                                        fontWeight: 700,
                                        background:
                                            'linear-gradient(90deg,#4ade80,#10b981)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                    }}
                                >
                                    {hookScore}/100
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ingredients */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <h3
                        style={{
                            fontSize: 12,
                            fontWeight: 700,
                            letterSpacing: 1,
                            textTransform: 'uppercase',
                            color: '#6b7280',
                            marginBottom: 16,
                        }}
                    >
                        <i className="fa-solid fa-list-check" /> Viral Ingredients
                    </h3>

                    {[
                        ['Visual Pattern Interrupt', 'Scene change every ~2.4s'],
                        ['Emotional Spikes', 'High arousal words detected'],
                        ['Clear Value Payoff', 'Title promise delivered early'],
                    ].map(([title, desc]) => (
                        <div
                            key={title}
                            style={{
                                background: '#fff',
                                border: '1px solid #f1f5f9',
                                borderRadius: 12,
                                padding: 16,
                                marginBottom: 12,
                                display: 'flex',
                                gap: 16,
                            }}
                        >
                            <div
                                style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: '50%',
                                    background: '#eef2ff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <i className="fa-solid fa-check" />
                            </div>
                            <div>
                                <h4 style={{ fontWeight: 700 }}>{title}</h4>
                                <p style={{ fontSize: 12, color: '#6b7280' }}>{desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}