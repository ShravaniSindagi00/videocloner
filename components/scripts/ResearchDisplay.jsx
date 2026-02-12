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

    const {
        summary,
        topicType,
        keyContext = [],
        timeline = [],
        keyFacts = [],
        stats = [], // New
        interestingStats = [], // Legacy
        techniques = [],
        examples = [],
        commonMistakes = [],
        misconceptions = [],
        eli5, // New
        howItWorks, // Legacy
        realWorldCases = [],
        contrastMoments = [], // New
        lastingImpact,
        viralAngles = [],
        platformNotes // New
    } = researchData;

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
            <style jsx>{`
                .research-grid-large {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                    gap: 16px;
                }
                
                .research-grid-medium {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 16px;
                }
                
                .research-grid-small {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 16px;
                }
                
                @media (max-width: 768px) {
                    .research-grid-large,
                    .research-grid-medium,
                    .research-grid-small {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                }
                
                @media (max-width: 480px) {
                    .research-grid-large,
                    .research-grid-medium,
                    .research-grid-small {
                        gap: 8px;
                    }
                }
            `}</style>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Executive Summary */}
            {summary && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#2563eb', position: 'relative' }}>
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
                                <div style={{ fontSize: '16px', fontWeight: '700', color: '#1d4ed8', fontStyle: 'italic' }}>
                                    "{summary.bigIdea}"
                                </div>
                            )}
                            {summary.whyNow && (
                                <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#374151', margin: 0 }}>{summary.whyNow}</p>
                            )}
                            {summary.targetRelevance && (
                                <div style={{ fontSize: '13px', padding: '8px 12px', background: '#f0f7ff', borderRadius: '6px', color: '#1e40af', border: '1px solid #dbeafe' }}>
                                    <strong>Relevance:</strong> {summary.targetRelevance}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Key Context */}
            {keyContext.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🌍 Key Context</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {keyContext.map((item, i) => (
                            <div key={i} style={listItemStyle}>
                                <div style={{ fontSize: '14px', color: '#111827', fontWeight: '600' }}>{item.year}: {item.event}</div>
                                {item.significance && <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>{item.significance}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Timeline / History */}
            {timeline.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>⏳ Timeline of Developments</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {timeline.map((item, i) => (
                            <div key={i} style={{ position: 'relative', paddingLeft: '20px', borderLeft: '2px solid #e5e7eb' }}>
                                <div style={{ position: 'absolute', left: '-7px', top: '0', width: '12px', height: '12px', borderRadius: '50%', background: '#3b82f6', border: '2px solid white' }}></div>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', marginBottom: '2px' }}>{item.period}</div>
                                <div style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>{item.development}</div>
                                {item.impact && <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>{item.impact}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Key Facts */}
            {keyFacts.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#d97706' }}>
                    <div style={headerStyle}>⚡ Key Facts & Shock Scores</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {keyFacts.map((fact, i) => (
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
            {techniques.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#8b5cf6' }}>
                    <div style={headerStyle}>🛠️ Core Techniques</div>
                    {techniques.map((tech, i) => (
                        <div key={i} style={listItemStyle}>
                            <div style={{ fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{tech.name}</div>
                            <div style={{ fontSize: '14px', color: '#4b5563' }}>{tech.description}</div>
                            {tech.outcome && <div style={{ fontSize: '12px', color: '#7c3aed', background: '#f5f3ff', padding: '4px 8px', borderRadius: '4px', marginTop: '8px', display: 'inline-block' }}>{tech.outcome}</div>}
                        </div>
                    ))}
                </div>
            )}

            {/* Examples */}
            {examples.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>📖 Practical Examples</div>
                    <div className="research-grid-medium">
                        {examples.map((ex, i) => (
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
            {commonMistakes.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#f43f5e' }}>
                    <div style={headerStyle}>⚠️ Common Mistakes</div>
                    {commonMistakes.map((item, i) => (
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
            {(stats.length > 0 || interestingStats.length > 0) && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>📈 Data & Statistics</div>
                    <div className="research-grid-small">
                        {(stats.length > 0 ? stats : interestingStats).map((stat, i) => (
                            <div key={i} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>{stat.title}</div>
                                <div style={{ fontSize: '24px', fontWeight: '800', color: '#2563eb', marginBottom: '4px' }}>{stat.value || stat.number}</div>
                                {stat.comparison && <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.4' }}>{stat.comparison}</div>}
                                {stat.source && <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '8px' }}>Ref: {stat.source}</div>}
                                {stat.shockScore && <div style={{ ...shockScoreStyle, margin: '8px 0 0 0', fontSize: '10px' }}>Shock: {stat.shockScore}/10</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Misconceptions */}
            {misconceptions.length > 0 && (
                <div style={{ ...sectionStyle, borderLeftWidth: '4px', borderLeftColor: '#ef4444' }}>
                    <div style={headerStyle}>❌ Misconceptions vs Reality</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {misconceptions.map((item, i) => (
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
            {realWorldCases.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🏢 Real-World Use Cases</div>
                    <div className="research-grid-large">
                        {realWorldCases.map((item, i) => (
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
            {contrastMoments.length > 0 && (
                <div style={{ ...sectionStyle, background: '#fffbeb', borderLeftWidth: '4px', borderLeftColor: '#f59e0b' }}>
                    <div style={headerStyle}>🌗 Contrast Moments (The Twist)</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {contrastMoments.map((moment, i) => (
                            <div key={i} style={{ fontSize: '14px', color: '#92400e', background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #fef3c7' }}>
                                🌀 {moment}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Viral Angles */}
            {viralAngles.length > 0 && (
                <div style={sectionStyle}>
                    <div style={headerStyle}>🎬 Viral Video Angles</div>
                    <div className="research-grid-large">
                        {viralAngles.map((angle, i) => (
                            <div key={i} style={{ padding: '16px', background: '#f0f9ff', borderRadius: '12px', border: '1px solid #bae6fd', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ fontWeight: '800', color: '#0369a1', fontSize: '15px' }}>"{angle.hookIdea || angle.title}"</div>
                                    {angle.platform && (
                                        <div style={{ fontSize: '9px', fontWeight: '900', background: '#0369a1', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>{angle.platform.toUpperCase()}</div>
                                    )}
                                </div>
                                <div style={{ fontSize: '14px', color: '#0c4a6e', lineHeight: '1.5' }}>{angle.strategy}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px' }}>
                                    <span style={{ fontSize: '11px', color: '#0369a1', fontWeight: '700' }}>Shock: {angle.shockScore}/10</span>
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
                    <div className="research-grid-small">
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
                                    color: '#3b82f6', 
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
