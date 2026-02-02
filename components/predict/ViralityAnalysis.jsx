'use client';

import { useState } from 'react';

export default function ViralityAnalysis({ result }) {
    if (!result) return null;

    // Use analysis object if it's nested (from API) or direct
    const data = result.analysis || result;

    const [expandedSections, setExpandedSections] = useState({
        hook: true,
        structure: true,
        style: true
    });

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
        <div className="flex flex-col gap-6">
            {/* Overall Score Card */}
            <div style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                borderRadius: '16px',
                padding: '32px',
                color: 'white',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: '600', opacity: 0.9, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Overall Score
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '16px' }}>
                        <span style={{ fontSize: '56px', fontWeight: '800' }}>{data.overallScore}</span>
                        <span style={{ fontSize: '24px', opacity: 0.8 }}>/10</span>
                    </div>
                    <p style={{ fontSize: '15px', lineHeight: '1.6', maxWidth: '80%', opacity: 0.95 }}>
                        <i className="fa-solid fa-lightbulb" style={{ marginRight: '8px' }}></i>
                        {data.overallJustification}
                    </p>
                </div>
                {/* Visual element (flame icon or similar) */}
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    width: '64px',
                    height: '64px',
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '32px'
                }}>
                    <i className="fa-solid fa-fire"></i>
                </div>
            </div>

            {/* Hook Analysis Section */}
            <AnalysisSection
                title="Hook Analysis"
                icon="fa-solid fa-person-rays"
                score={data.hook?.score}
                isExpanded={expandedSections.hook}
                onToggle={() => toggleSection('hook')}
            >
                <div>
                    <div style={{ marginBottom: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '8px', textTransform: 'uppercase' }}>Opening Hook</div>
                        <div style={{ fontSize: '15px', color: '#111827', fontStyle: 'italic', fontWeight: '500' }}>
                            "{data.hook?.openingText}"
                        </div>
                        <div style={{ marginTop: '8px' }}>
                            <span style={{ fontSize: '12px', background: '#f3e8ff', color: '#7e22ce', padding: '4px 12px', borderRadius: '20px', fontWeight: '600' }}>
                                {data.hook?.type}
                            </span>
                        </div>
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <i className="fa-solid fa-circle-check" style={{ color: '#10b981', fontSize: '14px' }}></i>
                            <span style={{ fontSize: '13px', fontWeight: '700', color: '#111827' }}>Strengths</span>
                        </div>
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                            {data.hook?.strengths?.map((strength, i) => (
                                <li key={i} style={{ fontSize: '13px', color: '#4b5563', marginBottom: '4px', display: 'flex', gap: '8px' }}>
                                    <span style={{ color: '#d1d5db' }}>•</span> {strength}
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
                score={data.structure?.score}
                isExpanded={expandedSections.structure}
                onToggle={() => toggleSection('structure')}
            >
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                        <div>
                            <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase' }}>Type</div>
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{data.structure?.type}</div>
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase' }}>Description</div>
                        <div style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.5' }}>{data.structure?.description}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase' }}>Best For</div>
                        <div style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.5' }}>{data.structure?.bestFor}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase' }}>Justification</div>
                        <div style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.5' }}>{data.structure?.justification}</div>
                    </div>
                    <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '16px' }}>
                        <span style={{ fontSize: '12px', background: '#fee2e2', color: '#dc2626', padding: '6px 16px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>
                            <i className="fa-solid fa-xmark" style={{ marginRight: '6px' }}></i> {data.structure?.ctaStatus}
                        </span>
                    </div>
                </div>
            </AnalysisSection>

            {/* Style Analysis Section */}
            <AnalysisSection
                title="Style Analysis"
                icon="fa-solid fa-palette"
                score={data.style?.score}
                isExpanded={expandedSections.style}
                onToggle={() => toggleSection('style')}
            >
                <div style={{ display: 'grid', gap: '24px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {data.style?.tags?.map((tag, i) => (
                            <span key={i} style={{ fontSize: '12px', background: '#fffbeb', color: '#b45309', padding: '6px 14px', borderRadius: '4px', fontWeight: '600', border: '1px solid #fde68a' }}>
                                {tag}
                            </span>
                        ))}
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                            <i className="fa-solid fa-wand-magic-sparkles" style={{ color: '#f59e0b', fontSize: '14px' }}></i>
                            <span style={{ fontSize: '13px', fontWeight: '700', color: '#111827' }}>Personality Markers</span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {data.style?.personalityMarkers?.map((marker, i) => (
                                <span key={i} style={{ fontSize: '12px', background: '#f5f3ff', color: '#7c3aed', padding: '6px 14px', borderRadius: '4px', fontWeight: '600' }}>
                                    {marker}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '8px' }}>
                        <div style={{ fontSize: '14px', color: '#4b5563' }}>
                            <span style={{ fontWeight: '700', color: '#111827' }}>Style resembles:</span> {data.style?.styleResembles}
                        </div>
                    </div>
                </div>
            </AnalysisSection>

            {/* Re-analyze Button */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                <button
                    onClick={() => window.location.reload()}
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

function AnalysisSection({ title, icon, score, children, isExpanded, onToggle }) {
    const getScoreColor = (score) => {
        if (score >= 8) return '#10b981';
        if (score >= 6) return '#f59e0b';
        return '#ef4444';
    };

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
                    <div style={{
                        background: `${getScoreColor(score)}15`,
                        color: getScoreColor(score),
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '13px',
                        fontWeight: '700'
                    }}>
                        {score}/10
                    </div>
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
