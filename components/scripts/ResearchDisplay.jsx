'use client';

import React from 'react';
import DOMPurify from 'dompurify';

const ResearchDisplay = ({ data, language = 'English' }) => {
    if (!data) return null;

    // Handle potential wrapper object from API
    let researchData = data;
    const rootCitations = data.citations || [];
    
    if (data.summary && typeof data.summary === 'object' && data.summary.summary) {
        researchData = data.summary;
    }

    // Backwards compatibility: If data is a string (HTML or Markdown), render it normally
    if (typeof researchData === 'string') {
        const isHTML = /<[a-z][\s\S]*>/i.test(researchData.trim());
        if (isHTML) {
            return (
                <div
                    className="research-html-output"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(researchData) }}
                />
            );
        }
        return <div style={{ whiteSpace: 'pre-wrap' }}>{researchData}</div>;
    }

    // Helper to check if an object or string has actual content (not just whitespace or "N/A")
    const hasContent = (val) => {
        if (!val) return false;
        if (typeof val === 'string') {
            const clean = val.trim().toLowerCase();
            return clean !== '' && clean !== 'n/a' && clean !== 'none' && clean !== 'null' && clean !== 'unknown';
        }
        if (Array.isArray(val)) {
            // For arrays, check if at least one item has content
            return val.some(item => {
                if (typeof item === 'string') return hasContent(item);
                if (typeof item === 'object') {
                    return Object.values(item).some(v => hasContent(v));
                }
                return false;
            });
        }
        if (typeof val === 'object') {
            return Object.values(val).some(v => hasContent(v));
        }
        return true;
    };

    const {
        summary,
        topicType,
        keyContext = [],
        timeline = [],
        keyFacts = [],
        stats = [],
        interestingStats = [],
        techniques = [],
        examples = [],
        commonMistakes = [],
        misconceptions = [],
        eli5,
        howItWorks,
        realWorldCases = [],
        contrastMoments = [],
        lastingImpact,
        viralAngles = [],
        platformNotes
    } = researchData;

    // Filtered data to ensure we don't show empty boxes
    const filteredKeyContext = (keyContext || []).filter(item => hasContent(item.year) || hasContent(item.event) || hasContent(item.significance));
    const filteredTimeline = (timeline || []).filter(item => hasContent(item.period) || hasContent(item.development) || hasContent(item.impact));
    const filteredKeyFacts = (keyFacts || []).filter(item => hasContent(item.title) || hasContent(item.description));
    const filteredStats = (stats.length > 0 ? stats : interestingStats || []).filter(s => hasContent(s.title) || hasContent(s.value) || hasContent(s.number));
    const filteredTechniques = (techniques || []).filter(t => hasContent(t.name) || hasContent(t.description));
    const filteredExamples = (examples || []).filter(ex => hasContent(ex.title) || hasContent(ex.description));
    const filteredCommonMistakes = (commonMistakes || []).filter(cm => hasContent(cm.mistake) || hasContent(cm.fix));
    const filteredMisconceptions = (misconceptions || []).filter(m => hasContent(m.myth) || hasContent(m.truth));
    const filteredRealWorldCases = (realWorldCases || []).filter(r => hasContent(r.who) || hasContent(r.subject) || hasContent(r.what) || hasContent(r.interaction));
    const filteredViralAngles = (viralAngles || []).filter(v => hasContent(v.hookIdea) || hasContent(v.title) || hasContent(v.strategy));
    const filteredContrastMoments = (contrastMoments || []).filter(m => hasContent(m));

    const isRTL = language === 'Arabic';

    const sectionStyle = {
        marginBottom: '24px',
        padding: '20px',
        background: 'white',
        borderRadius: '12px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: '#e5e7eb',
        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        direction: isRTL ? 'rtl' : 'ltr',
        textAlign: isRTL ? 'right' : 'left'
    };

    const headerStyle = {
        fontSize: '16px',
        fontWeight: '700',
        color: '#111827',
        marginBottom: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    };

    const listItemStyle = {
        marginBottom: '12px',
        paddingLeft: isRTL ? '0' : '16px',
        paddingRight: isRTL ? '16px' : '0',
        borderLeft: isRTL ? 'none' : '2px solid #f3f4f6',
        borderRight: isRTL ? '2px solid #f3f4f6' : 'none',
    };

    const shockScoreStyle = {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '4px',
        fontSize: '11px',
        fontWeight: '700',
        background: '#fff7ed',
        color: '#d97706',
        marginLeft: isRTL ? '0' : '8px',
        marginRight: isRTL ? '8px' : '0'
    };

    return (
        <>
            <style>{`
                .research-display-grid-large {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                    gap: 16px;
                }
                
                .research-display-grid-medium {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 16px;
                }
                
                .research-display-grid-small {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }
                
                @media (max-width: 768px) {
                    .research-display-grid-large,
                    .research-display-grid-medium,
                    .research-display-grid-small {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                }
            `}</style>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Executive Summary */}
            {summary && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#7c3aed', position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={headerStyle}>📋 Executive Summary</div>
                        {topicType && (
                            <div style={{ 
                                fontSize: '10px', 
                                fontWeight: '800', 
                                textTransform: 'uppercase', 
                                padding: '2px 8px', 
                                borderRadius: '12px', 
                                background: '#dcfce7', 
                                color: '#166534',
                                border: '1px solid #bbf7d0'
                            }}>
                                {topicType}
                            </div>
                        )}
                    </div>
                    {typeof summary === 'string' ? (
                        <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#374151', margin: 0 }}>{summary}</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {summary.bigIdea && (
                                <div style={{ fontSize: '16px', fontWeight: '700', color: '#7c3aed', fontStyle: 'italic' }}>
                                    &quot;{summary.bigIdea}&quot;
                                </div>
                            )}
                            {summary.whyNow && (
                                <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#374151', margin: 0 }}>{summary.whyNow}</p>
                            )}
                            {summary.targetRelevance && (
                                <div style={{ fontSize: '13px', padding: '8px 12px', background: 'rgba(109, 40, 217, 0.04)', borderRadius: '6px', color: '#7c3aed', border: '1px solid #e9d5ff' }}>
                                    <strong>Relevance:</strong> {summary.targetRelevance}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Key Context */}
            {filteredKeyContext.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🌍 Key Context</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {filteredKeyContext.map((item, i) => (
                            <div key={i} style={listItemStyle}>
                                <div style={{ fontSize: '14px', color: '#111827', fontWeight: '600' }}>{item.year}: {item.event}</div>
                                {item.significance && <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>{item.significance}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Timeline / History */}
            {filteredTimeline.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>⏳ Timeline of Developments</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {filteredTimeline.map((item, i) => (
                            <div key={i} style={{ position: 'relative', paddingLeft: '20px', borderLeft: '2px solid #e5e7eb' }}>
                                <div style={{ position: 'absolute', left: '-7px', top: '0', width: '12px', height: '12px', borderRadius: '50%', background: '#7c3aed', border: '2px solid white' }}></div>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#7c3aed', marginBottom: '2px' }}>{item.period}</div>
                                <div style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>{item.development}</div>
                                {item.impact && <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>{item.impact}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Key Facts */}
            {filteredKeyFacts.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#d97706' }}>
                    <div style={headerStyle}>⚡ Key Facts & Shock Scores</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {filteredKeyFacts.map((fact, i) => (
                            <div key={i} style={listItemStyle}>
                                <div style={{ fontWeight: '600', color: '#111827', marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span>{fact.title}</span>
                                    <span style={shockScoreStyle}>Shock: {fact.shockScore}/10</span>
                                </div>
                                <div style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.5' }}>{fact.description}</div>
                                {fact.analogy && (
                                    <div style={{ fontSize: '13px', color: '#92400e', fontStyle: 'italic', marginTop: '6px' }}>
                                        💡 {fact.analogy}
                                    </div>
                                )}
                                {fact.visualCue && (
                                    <div style={{ fontSize: '12px', color: '#059669', background: '#ecfdf5', padding: '6px 10px', borderRadius: '6px', marginTop: '8px', border: '1px dashed #10b981' }}>
                                        🎬 <strong>Visual Cue:</strong> {fact.visualCue}
                                    </div>
                                )}
                                {fact.source && (
                                    <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '4px', textAlign: isRTL ? 'left' : 'right' }}>
                                        Source: {fact.source}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Techniques */}
            {filteredTechniques.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#8b5cf6' }}>
                    <div style={headerStyle}>🛠️ Core Techniques</div>
                    {filteredTechniques.map((tech, i) => (
                        <div key={i} style={listItemStyle}>
                            <div style={{ fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{tech.name}</div>
                            <div style={{ fontSize: '14px', color: '#4b5563' }}>{tech.description}</div>
                            {tech.outcome && <div style={{ fontSize: '12px', color: '#7c3aed', background: '#f5f3ff', padding: '4px 8px', borderRadius: '4px', marginTop: '8px', display: 'inline-block' }}>{tech.outcome}</div>}
                        </div>
                    ))}
                </div>
            )}

            {/* Examples */}
            {filteredExamples.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>📖 Practical Examples</div>
                    <div className="research-display-grid-medium">
                        {filteredExamples.map((ex, i) => (
                            <div key={i} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>{ex.title}</div>
                                <div style={{ fontSize: '13px', color: '#475569', marginBottom: '8px' }}>{ex.description}</div>
                                {ex.keyTakeaway && <div style={{ fontSize: '12px', color: '#334155', borderTop: '1px solid #cbd5e1', paddingTop: '8px', fontStyle: 'italic' }}>Takeaway: {ex.keyTakeaway}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Common Mistakes */}
            {filteredCommonMistakes.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#f43f5e' }}>
                    <div style={headerStyle}>⚠️ Common Mistakes</div>
                    {filteredCommonMistakes.map((item, i) => (
                        <div key={i} style={listItemStyle}>
                            <div style={{ fontSize: '14px', color: '#4b5563', marginBottom: '8px' }}>
                                <span style={{ fontWeight: '700', color: '#e11d48' }}>Mistake:</span> {item.mistake}
                            </div>
                            <div style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                                <span style={{ fontWeight: '700', color: '#059669' }}>The Fix:</span> {item.fix}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Stats */}
            {filteredStats.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>📈 Data & Statistics</div>
                    <div className="research-display-grid-small">
                        {filteredStats.map((stat, i) => (
                            <div key={i} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>{stat.title}</div>
                                <div style={{ fontSize: '24px', fontWeight: '800', color: '#7c3aed', marginBottom: '4px' }}>{stat.value || stat.number}</div>
                                {stat.comparison && <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.4' }}>{stat.comparison}</div>}
                                {stat.source && <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '8px' }}>Ref: {stat.source}</div>}
                                {stat.shockScore && <div style={{ ...shockScoreStyle, margin: '8px 0 0 0', fontSize: '10px' }}>Shock: {stat.shockScore}/10</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Misconceptions */}
            {filteredMisconceptions.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#ef4444' }}>
                    <div style={headerStyle}>❌ Misconceptions vs Reality</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {filteredMisconceptions.map((item, i) => (
                            <div key={i} style={listItemStyle}>
                                <div style={{ fontSize: '14px', color: '#4b5563', marginBottom: '4px' }}>
                                    <span style={{ fontWeight: '700', color: '#ef4444' }}>Myth:</span> {item.myth}
                                </div>
                                <div style={{ fontSize: '14px', color: '#059669', fontWeight: '700' }}>
                                    <span style={{ fontWeight: '700', color: '#16a34a' }}>Reality:</span> {item.truth}
                                </div>
                                {item.explanation && (
                                    <div style={{ fontSize: '13px', color: '#4b5563', marginTop: '4px', paddingLeft: '12px', borderLeft: '2px solid #f3f4f6' }}>
                                        {item.explanation}
                                    </div>
                                )}
                                {item.shockScore && <span style={{ ...shockScoreStyle, marginTop: '8px' }}>Shock: {item.shockScore}/10</span>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* How It Works (ELI5) */}
            {(eli5 || howItWorks) && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>👶 How It Works (ELI5)</div>
                    <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#374151', margin: 0 }}>{eli5 || howItWorks}</p>
                </div>
            )}
            
            {/* Lasting Impact */}
            {lastingImpact && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#10b981' }}>
                    <div style={headerStyle}>🏛️ Lasting Impact</div>
                    <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#374151' }}>{lastingImpact}</p>
                </div>
            )}

            {/* Real World Cases */}
            {filteredRealWorldCases.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🏢 Real-World Use Cases</div>
                    <div className="research-display-grid-large">
                        {filteredRealWorldCases.map((item, i) => (
                            <div key={i} style={{ padding: '16px', background: '#f9fafb', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                                <div style={{ fontWeight: '700', color: '#111827', fontSize: '15px', marginBottom: '8px' }}>
                                    👤 {item.who || item.subject}
                                </div>
                                <div style={{ fontSize: '14px', color: '#4b5563', marginBottom: '8px' }}>
                                    <strong>Usage:</strong> {item.what || item.interaction}
                                </div>
                                {(item.impact) && (
                                    <div style={{ fontSize: '13px', color: '#059669', background: '#ecfdf5', padding: '6px 10px', borderRadius: '6px', fontWeight: '600' }}>
                                        🎯 Result: {item.impact}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Contrast Moments */}
            {filteredContrastMoments.length > 0 && (
                <div style={{ ...sectionStyle, background: '#fffbeb', borderLeftWidth: '4px', borderLeftColor: '#f59e0b' }}>
                    <div style={headerStyle}>🌗 Contrast Moments (The Twist)</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {filteredContrastMoments.map((moment, i) => (
                            <div key={i} style={{ fontSize: '14px', color: '#92400e', background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #fef3c7' }}>
                                🌀 {moment}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Viral Angles */}
            {filteredViralAngles.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🎬 Viral Video Angles</div>
                    <div className="research-display-grid-large">
                        {filteredViralAngles.map((angle, i) => (
                            <div key={i} style={{ padding: '16px', background: 'rgba(109, 40, 217, 0.04)', borderRadius: '12px', border: '1px solid #e9d5ff', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ fontWeight: '800', color: '#7c3aed', fontSize: '15px' }}>&quot;{angle.hookIdea || angle.title}&quot;</div>
                                    {angle.platform && (
                                        <div style={{ fontSize: '9px', fontWeight: '900', background: '#7c3aed', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>{angle.platform.toUpperCase()}</div>
                                    )}
                                </div>
                                <div style={{ fontSize: '14px', color: '#6d28d9', lineHeight: '1.5' }}>{angle.strategy}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px' }}>
                                    <span style={{ fontSize: '11px', color: '#7c3aed', fontWeight: '700' }}>Shock: {angle.shockScore}/10</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Platform Notes */}
            {platformNotes && Object.values(platformNotes).some(v => v) && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>📱 Platform Optimization</div>
                    <div className="research-display-grid-small">
                        {platformNotes.tiktok && (
                            <div style={{ padding: '12px', background: '#000', borderRadius: '12px', color: '#fff' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '8px', color: '#ff0050' }}>TIKTOK</div>
                                <div style={{ fontSize: '13px', lineHeight: '1.4' }}>{platformNotes.tiktok}</div>
                            </div>
                        )}
                        {platformNotes.youtube && (
                            <div style={{ padding: '12px', background: '#ff0000', borderRadius: '12px', color: '#fff' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '8px', color: '#fff' }}>YOUTUBE</div>
                                <div style={{ fontSize: '13px', lineHeight: '1.4' }}>{platformNotes.youtube}</div>
                            </div>
                        )}
                        {platformNotes.instagram && (
                            <div style={{ padding: '12px', background: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)', borderRadius: '12px', color: '#fff' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '8px', color: '#fff' }}>INSTAGRAM</div>
                                <div style={{ fontSize: '13px', lineHeight: '1.4' }}>{platformNotes.instagram}</div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Citations */}
            {rootCitations.length > 0 && (
                <div style={{ ...sectionStyle, background: '#f8fafc', border: '1px dashed #cbd5e1' }}>
                    <div style={{ ...headerStyle, fontSize: '14px', color: '#64748b' }}>🔗 Sources & Citations</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {rootCitations.map((url, i) => (
                            <a 
                                key={i} 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                style={{ 
                                    fontSize: '12px', 
                                    color: '#7c3aed', 
                                    textDecoration: 'none',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                [{i + 1}] {url}
                            </a>
                        ))}
                    </div>
                </div>
            )}
            </div>
        </>
    );
};

export default ResearchDisplay;
