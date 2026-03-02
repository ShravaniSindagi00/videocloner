'use client';

import { useState, useEffect, useRef } from 'react';

export default function ViralityAnalysis({ result, onRunAnalysis, videoId, platform, userId }) {
    const [expandedSections, setExpandedSections] = useState({
        hook: true,
        structure: true,
        style: true
    });

    const [cachedResult, setCachedResult] = useState(null);
    const [checkingCache, setCheckingCache] = useState(false);
    const [cacheChecked, setCacheChecked] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const analyzingRef = useRef(false);

    // Reset cache + analyzing state whenever the video changes
    useEffect(() => {
        setCachedResult(null);
        setCacheChecked(false);
        setCheckingCache(false);
        setIsAnalyzing(false);
        analyzingRef.current = false;
    }, [videoId]);

    // When a result arrives (analysis done), release the lock
    useEffect(() => {
        if (result) {
            setIsAnalyzing(false);
            analyzingRef.current = false;
        }
    }, [result]);

    // If no result passed in, check the DB for existing cached analysis
    useEffect(() => {
        if (result || cacheChecked || !videoId || !userId) return;

        async function checkCache() {
            setCheckingCache(true);
            try {
                const params = new URLSearchParams({ videoId, userId: String(userId), platform: platform || 'youtube' });
                console.log("params", params.toString());
                const res = await fetch(`/api/video/analysis?${params.toString()}`);
                if (res.ok) {
                    const data = await res.json();
                    console.log("data", data);
                    if (data?.exists && data?.analysis?.hook) {
                        setCachedResult(data);
                    }
                }
                // 404 means no cached analysis for this user — fall through to showing the button
            } catch (e) {
                // Network error — fall through to showing the button
            } finally {
                setCheckingCache(false);
                setCacheChecked(true);
            }
        }

        checkCache();
    }, [videoId, userId, result, cacheChecked]);

    const activeResult = result || cachedResult;

    // While we're checking the DB cache, show a subtle loading state
    if (checkingCache) {
        return (
            <div style={{
                padding: '40px',
                textAlign: 'center',
                background: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px'
            }}>
                <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #ede9fe, #f5f3ff)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    color: '#8b5cf6'
                }}>
                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                </div>
                <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>Checking for existing analysis…</h3>
                    <p style={{ fontSize: '13px', color: '#9ca3af' }}>This will only take a moment.</p>
                </div>
            </div>
        );
    }

    if (!activeResult) {
        return (
            <div style={{
                padding: '40px',
                textAlign: 'center',
                background: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-4)'
            }}>
                <div>
                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>Deep Virality Analysis</h3>
                    <p style={{ fontSize: '14px', color: '#6b7280', maxWidth: '320px', margin: '0 auto' }}>
                        Run our advanced AI engine to break down the hook, structure, and style of this video.
                    </p>
                </div>

                <div style={{ width: '100%', maxWidth: '320px' }}>
                    <button
                        disabled={isAnalyzing}
                        onClick={() => {
                            if (analyzingRef.current) return;
                            analyzingRef.current = true;
                            setIsAnalyzing(true);
                            onRunAnalysis();
                        }}
                        style={{
                            width: '100%',
                            padding: '14px 24px',
                            background: isAnalyzing
                                ? 'linear-gradient(135deg, #a5b4fc 0%, #c4b5fd 100%)'
                                : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            fontSize: '15px',
                            fontWeight: '700',
                            cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px',
                            boxShadow: '0 4px 6px -1px rgba(99, 102, 241, 0.2)',
                            opacity: isAnalyzing ? 0.8 : 1,
                            transition: 'all 0.2s'
                        }}
                    >
                        {isAnalyzing
                            ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Analyzing…</>
                            : <><i className="fa-solid fa-bolt"></i> Start Deep Analysis</>
                        }
                    </button>
                    <p style={{
                        marginTop: '12px',
                        fontSize: '12px',
                        color: '#9ca3af',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                    }}>
                        <i className="fa-solid fa-clock"></i>
                        Takes 2-5 minutes to complete
                    </p>
                </div>
            </div>
        );
    }

    // Use analysis object if it's nested (from API) or direct
    const data = activeResult.analysis || activeResult;

    const toggleSection = (section) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const getScoreColor = (score) => {
        if (score >= 8) return '#10b981';
        if (score >= 6) return '#f59e0b';
        return '#ef4444';
    };

    return (
        <div className="flex flex-col gap-8">
            {/* Insights Section (Replaces Overall Score Card) */}
            {data.topInsight && (
                <div style={{
                    background: '#f8fafc',
                    borderRadius: '16px',
                    padding: '24px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px'
                }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <div style={{
                            minWidth: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: '#fef3c7',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#d97706'
                        }}>
                            <i className="fa-solid fa-lightbulb" style={{ margin: 'auto' }}></i>
                        </div>
                        <div>
                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '2px' }}>Top Insight</div>
                            <div style={{ fontSize: '15px', color: '#1e293b', fontWeight: '500', lineHeight: '1.5' }}>{data.topInsight}</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Vertical Stack of Analysis Sections */}
            <div className="flex flex-col gap-6">
                {/* Hook Analysis Section */}
                <AnalysisSection
                    title="Hook Analysis"
                    icon="fa-solid fa-person-rays"
                    isExpanded={expandedSections.hook}
                    onToggle={() => toggleSection('hook')}
                >
                    <div className="flex flex-col gap-6">
                        <div>
                            <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '8px', textTransform: 'uppercase' }}>Opening Hook Text</div>
                            <div style={{ fontSize: '15px', color: '#111827', fontStyle: 'italic', fontWeight: '500', padding: '12px', background: '#f8fafc', borderRadius: '8px', borderLeft: '4px solid #6366f1' }}>
                                "{data.hook?.text}"
                            </div>
                            <div style={{ marginTop: '12px' }}>
                                <span style={{ fontSize: '12px', background: '#f3e8ff', color: '#7e22ce', padding: '4px 12px', borderRadius: '20px', fontWeight: '600' }}>
                                    {data.hook?.type}
                                </span>
                            </div>
                        </div>

                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <i className="fa-solid fa-circle-check" style={{ color: '#10b981', fontSize: '14px' }}></i>
                                <span style={{ fontSize: '13px', fontWeight: '700', color: '#111827' }}>Strategic Strengths</span>
                            </div>
                            <ul className="flex flex-col gap-2">
                                {data.hook?.strengths?.map((strength, i) => (
                                    <li key={i} style={{ fontSize: '14px', color: '#374151', padding: '10px 14px', background: '#f0fdf4', borderRadius: '8px', borderLeft: '3px solid #10b981' }}>
                                        {strength}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </AnalysisSection>

                {/* Structure Analysis Section */}
                <AnalysisSection
                    title="Structure Analysis"
                    icon="fa-solid fa-table-columns"
                    isExpanded={expandedSections.structure}
                    onToggle={() => toggleSection('structure')}
                >
                    <div className="flex flex-col gap-6">
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '12px', background: '#ecfdf5', color: '#059669', padding: '6px 14px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                                Format: {data.structure?.type}
                            </span>
                            <span style={{ fontSize: '12px', background: data.structure?.hasCTA ? '#f0f9ff' : '#fff1f2', color: data.structure?.hasCTA ? '#0284c7' : '#e11d48', padding: '6px 14px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                                <i className={`fa-solid ${data.structure?.hasCTA ? 'fa-bullhorn' : 'fa-xmark'}`} style={{ marginRight: '6px' }}></i>
                                {data.structure?.hasCTA ? 'Call to Action Detected' : 'No CTA Found'}
                            </span>
                        </div>

                        <div>
                            <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '8px', textTransform: 'uppercase' }}>Format Description</div>
                            <p style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.6', background: '#f9fafb', padding: '16px', borderRadius: '8px' }}>
                                {data.structure?.description}
                            </p>
                        </div>

                        <div>
                            <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '8px', textTransform: 'uppercase' }}>Strategic Justification</div>
                            <p style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.6', background: '#f9fafb', padding: '16px', borderRadius: '8px' }}>
                                {data.structure?.justification}
                            </p>
                        </div>

                        <div>
                            <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '8px', textTransform: 'uppercase' }}>Best For</div>
                            <p style={{ fontSize: '14px', color: '#4b5563', fontWeight: '500' }}>
                                {data.structure?.bestFor}
                            </p>
                        </div>
                    </div>
                </AnalysisSection>

                {/* Style Analysis Section */}
                <AnalysisSection
                    title="Style Analysis"
                    icon="fa-solid fa-palette"
                    isExpanded={expandedSections.style}
                    onToggle={() => toggleSection('style')}
                >
                    <div className="flex flex-col gap-6">
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '12px', background: 'rgba(109, 40, 217, 0.08)', color: '#7c3aed', padding: '6px 14px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                                Tone: {data.style?.tone}
                            </span>
                            <span style={{ fontSize: '12px', background: '#fffbeb', color: '#b45309', padding: '6px 14px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                                Energy: {data.style?.energy}
                            </span>
                            <span style={{ fontSize: '12px', background: '#f5f3ff', color: '#7c3aed', padding: '6px 14px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                                Vocabulary: {data.style?.vocabularyLevel}
                            </span>
                        </div>

                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <i className="fa-solid fa-wand-magic-sparkles" style={{ color: '#f59e0b', fontSize: '14px' }}></i>
                                <span style={{ fontSize: '13px', fontWeight: '700', color: '#111827' }}>Personality Markers</span>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {data.style?.personalityMarkers?.map((marker, i) => (
                                    <span key={i} style={{ fontSize: '12px', background: '#fdf4ff', color: '#a21caf', padding: '6px 14px', borderRadius: '20px', fontWeight: '600', border: '1px solid #fae8ff' }}>
                                        {marker}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '14px', color: '#4b5563' }}>
                                <span style={{ fontWeight: '700', color: '#1e293b', display: 'block', marginBottom: '4px', textTransform: 'uppercase', fontSize: '11px' }}>Comparable To:</span>
                                <span style={{ fontSize: '15px', color: '#334155', fontWeight: '500' }}>{data.style?.comparableTo}</span>
                            </div>
                        </div>
                    </div>
                </AnalysisSection>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                <button
                    onClick={onRunAnalysis}
                    style={{
                        padding: '10px 24px',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#4b5563',
                        background: 'white',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => {
                        e.currentTarget.style.background = '#f9fafb';
                        e.currentTarget.style.borderColor = '#d1d5db';
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.background = 'white';
                        e.currentTarget.style.borderColor = '#e5e7eb';
                    }}
                >
                    <i className="fa-solid fa-rotate"></i> Re-analyze
                </button>
            </div>
        </div>
    );
}

function AnalysisSection({ title, icon, children, isExpanded, onToggle }) {
    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '16px',
            overflow: 'hidden'
        }}>
            <div
                onClick={onToggle}
                style={{
                    padding: '20px 24px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    userSelect: 'none',
                    background: isExpanded ? 'transparent' : '#f9fafb'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ fontSize: '20px', color: '#4b5563' }}>
                        <i className={icon}></i>
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>{title}</h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <i className={`fa-solid fa-chevron-${isExpanded ? 'up' : 'down'}`} style={{ fontSize: '14px', color: '#9ca3af' }}></i>
                </div>
            </div>
            {isExpanded && (
                <div style={{ padding: '0 24px 24px 24px', borderTop: '1px solid #f3f4f6', paddingTop: '20px' }}>
                    {children}
                </div>
            )}
        </div>
    );
}
