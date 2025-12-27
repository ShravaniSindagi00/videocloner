'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ViralAnalysis } from '@/lib/viralAnalysis';
import { Storage } from '@/lib/storage';

export default function ViralDNA({ video, analysis }) {
    const router = useRouter();

    // Real hook analysis
    const hookAnalysis = useMemo(() => {
        return ViralAnalysis.analyzeHook(video.title, video.description);
    }, [video.title, video.description]);

    // Real viral ingredients
    const ingredients = useMemo(() => {
        return ViralAnalysis.analyzeViralIngredients(video);
    }, [video]);

    // Why it went viral summary
    const viralSummary = useMemo(() => {
        return ViralAnalysis.generateViralSummary(video, ingredients);
    }, [video, ingredients]);

    // Pacing visualization (simulated based on video length patterns)
    const pacingData = useMemo(() => {
        const segments = 40;
        // Create a more realistic pacing curve based on typical viral video structure
        return Array.from({ length: segments }, (_, i) => {
            let energy = 40;
            // Hook (first 10%) - high energy
            if (i < segments * 0.1) energy = 85 + Math.random() * 15;
            // Setup (10-25%) - medium energy
            else if (i < segments * 0.25) energy = 50 + Math.random() * 20;
            // Build (25-60%) - rising energy
            else if (i < segments * 0.6) energy = 40 + (i / segments) * 40 + Math.random() * 15;
            // Climax (60-80%) - peak energy
            else if (i < segments * 0.8) energy = 75 + Math.random() * 25;
            // Resolution (80-100%) - tapering with CTA spike at end
            else energy = 60 + Math.random() * 20 + (i > segments * 0.95 ? 30 : 0);

            return Math.min(100, Math.max(20, energy));
        });
    }, [video.id]);

    // Handle "Replicate This" - creates a new draft based on this video's patterns
    const handleReplicate = () => {
        const replicationData = ViralAnalysis.extractReplicationData(video);

        // Create a new draft with pre-filled data
        const newDraft = {
            id: `draft-${Date.now()}`,
            title: `Inspired by: ${video.title.substring(0, 30)}...`,
            content: '',
            status: 'idea',
            createdAt: new Date().toISOString(),
            replicatedFrom: {
                videoId: video.id,
                videoTitle: video.title,
                patterns: replicationData
            },
            aiSuggestions: {
                titlePatterns: replicationData.titleStructure,
                emotionalTriggers: replicationData.emotionalTriggers,
                recommendedDay: replicationData.publishDay,
                recommendedHour: replicationData.publishHour
            }
        };

        // Save to drafts
        const existingDrafts = Storage.get('sa_drafts', []);
        Storage.set('sa_drafts', [newDraft, ...existingDrafts]);

        // Navigate to drafts page
        router.push('/drafts');
    };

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
            {/* Background Blob */}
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

            {/* Header */}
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
                        AI-powered analysis of viral patterns
                    </p>
                </div>

                <button
                    onClick={handleReplicate}
                    style={{
                        background: 'linear-gradient(90deg,#2563eb,#4f46e5)',
                        color: '#fff',
                        padding: '10px 20px',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 600,
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'transform 0.2s, box-shadow 0.2s'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 6px 20px rgba(59,130,246,0.4)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(59,130,246,0.3)';
                    }}
                >
                    <i className="fa-solid fa-copy" />
                    Replicate This
                </button>
            </div>

            {/* Why It Went Viral Summary */}
            <div
                style={{
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                    border: '1px solid #bbf7d0',
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 24,
                    position: 'relative',
                    zIndex: 1,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div
                        style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: '#10b981',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: 16,
                        }}
                    >
                        <i className="fa-solid fa-lightbulb" />
                    </div>
                    <div>
                        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#166534' }}>
                            Why This Went Viral
                        </h3>
                        <p style={{ fontSize: 12, color: '#16a34a' }}>{viralSummary.headline}</p>
                    </div>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {viralSummary.reasons.map((reason, idx) => (
                        <li key={idx} style={{ fontSize: 13, color: '#166534' }}>
                            {reason}
                        </li>
                    ))}
                </ul>
            </div>

            {/* Content Grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 32,
                    position: 'relative',
                    zIndex: 1,
                }}
            >
                {/* Left Column: Pacing + Hook */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {/* Pacing Map */}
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
                                <i className="fa-solid fa-heart-pulse" /> Estimated Pacing Map
                            </h3>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>
                                Energy Flow
                            </span>
                        </div>

                        <div
                            style={{
                                height: 140,
                                display: 'flex',
                                gap: 2,
                                alignItems: 'flex-end',
                                position: 'relative',
                            }}
                        >
                            {pacingData.map((val, i) => {
                                let color = '#cbd5f5';
                                // Hook zone
                                if (i < pacingData.length * 0.1) color = '#f43f5e';
                                // Climax zone
                                else if (i >= pacingData.length * 0.6 && i < pacingData.length * 0.8) color = '#8b5cf6';
                                // CTA zone
                                else if (i >= pacingData.length * 0.95) color = '#3b82f6';

                                return (
                                    <div
                                        key={i}
                                        style={{
                                            flex: 1,
                                            height: `${val}%`,
                                            background: color,
                                            borderRadius: '2px 2px 0 0',
                                            opacity: 0.85,
                                            transition: 'height 0.3s ease'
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

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 10, color: '#94a3b8' }}>
                            <span><span style={{ display: 'inline-block', width: 8, height: 8, background: '#f43f5e', borderRadius: 2, marginRight: 4 }}></span> Hook</span>
                            <span><span style={{ display: 'inline-block', width: 8, height: 8, background: '#8b5cf6', borderRadius: 2, marginRight: 4 }}></span> Climax</span>
                            <span><span style={{ display: 'inline-block', width: 8, height: 8, background: '#3b82f6', borderRadius: 2, marginRight: 4 }}></span> CTA</span>
                        </div>
                    </div>

                    {/* Hook Score Card */}
                    <div
                        style={{
                            background: 'linear-gradient(135deg, #020617, #1e293b)',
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
                                fontSize: 18,
                                fontStyle: 'italic',
                                lineHeight: 1.4,
                                marginBottom: 20,
                                color: '#e2e8f0'
                            }}
                        >
                            "{video.title.length > 60 ? video.title.substring(0, 60) + '...' : video.title}"
                        </h3>

                        <div
                            style={{
                                display: 'flex',
                                gap: 24,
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
                                        marginBottom: 4
                                    }}
                                >
                                    HOOK SCORE
                                </div>
                                <div
                                    style={{
                                        fontSize: 36,
                                        fontWeight: 700,
                                        background: hookAnalysis.score >= 70
                                            ? 'linear-gradient(90deg,#4ade80,#10b981)'
                                            : hookAnalysis.score >= 50
                                                ? 'linear-gradient(90deg,#fbbf24,#f59e0b)'
                                                : 'linear-gradient(90deg,#f87171,#ef4444)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                    }}
                                >
                                    {hookAnalysis.score}
                                </div>
                            </div>

                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>BREAKDOWN</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {hookAnalysis.breakdown.slice(0, 4).map((item, idx) => (
                                        <span
                                            key={idx}
                                            style={{
                                                fontSize: 10,
                                                padding: '3px 8px',
                                                borderRadius: 4,
                                                background: item.good ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                                color: item.good ? '#6ee7b7' : '#fca5a5'
                                            }}
                                        >
                                            {item.factor} {item.impact}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Viral Ingredients */}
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
                        <i className="fa-solid fa-flask" /> Viral Ingredients
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {ingredients.map((ingredient) => (
                            <div
                                key={ingredient.id}
                                style={{
                                    background: ingredient.detected ? '#fff' : '#f9fafb',
                                    border: `1px solid ${ingredient.detected ? '#e5e7eb' : '#f3f4f6'}`,
                                    borderRadius: 12,
                                    padding: 16,
                                    display: 'flex',
                                    gap: 16,
                                    opacity: ingredient.detected ? 1 : 0.6,
                                    transition: 'all 0.2s'
                                }}
                            >
                                <div
                                    style={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: '50%',
                                        background: ingredient.detected ? `${ingredient.color}15` : '#f3f4f6',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: ingredient.color,
                                        fontSize: 16,
                                        flexShrink: 0
                                    }}
                                >
                                    <i className={`fa-solid ${ingredient.icon}`} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                        <h4 style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>
                                            {ingredient.title}
                                        </h4>
                                        {ingredient.detected ? (
                                            <span style={{ fontSize: 10, color: '#10b981', fontWeight: 600 }}>
                                                <i className="fa-solid fa-check" /> Detected
                                            </span>
                                        ) : (
                                            <span style={{ fontSize: 10, color: '#9ca3af' }}>
                                                Not detected
                                            </span>
                                        )}
                                    </div>
                                    <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>
                                        {ingredient.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Suggestions if hook score is low */}
                    {viralSummary.hookSuggestions.length > 0 && (
                        <div
                            style={{
                                marginTop: 20,
                                background: '#fffbeb',
                                border: '1px solid #fde68a',
                                borderRadius: 8,
                                padding: 16
                            }}
                        >
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e', marginBottom: 8 }}>
                                <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: 6 }} />
                                Improvement Tips
                            </div>
                            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: '#a16207' }}>
                                {viralSummary.hookSuggestions.map((suggestion, idx) => (
                                    <li key={idx}>{suggestion}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}