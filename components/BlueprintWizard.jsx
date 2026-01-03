'use client';

import React, { useState, useRef, useEffect } from 'react';
import posthog from 'posthog-js';

export default function BlueprintWizard({ onSelectVideo, onSwitchToManual }) {
    const [messages, setMessages] = useState([
        {
            type: 'assistant',
            content: "👋 Hey! I'm your Blueprint Wizard. Tell me what kind of video you want to create, and I'll help you find trending topics, viral videos to learn from, and actionable tips.",
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [researchData, setResearchData] = useState(null);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMessage = input.trim();
        setInput('');

        // Add user message
        setMessages(prev => [...prev, {
            type: 'user',
            content: userMessage,
            timestamp: new Date()
        }]);

        // Add thinking message
        setLoading(true);
        setMessages(prev => [...prev, {
            type: 'assistant',
            content: '🔍 Researching your topic...',
            isThinking: true,
            timestamp: new Date()
        }]);

        try {
            const res = await fetch('/api/blueprint/wizard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: userMessage })
            });

            const data = await res.json();

            // Remove thinking message and add response
            setMessages(prev => {
                const withoutThinking = prev.filter(m => !m.isThinking);
                return [...withoutThinking, {
                    type: 'assistant',
                    content: data,
                    isResearch: true,
                    timestamp: new Date()
                }];
            });

            setResearchData(data);

            // Track blueprint wizard query event
            posthog.capture('blueprint_wizard_query', {
                query: userMessage,
                query_length: userMessage.length,
                success: data.success,
                keywords_count: data.keywords?.length || 0,
                outliers_count: data.outliers?.length || 0,
                has_suggested_title: Boolean(data.suggestedTitle),
            });

        } catch (error) {
            posthog.captureException(error);
            setMessages(prev => {
                const withoutThinking = prev.filter(m => !m.isThinking);
                return [...withoutThinking, {
                    type: 'assistant',
                    content: '❌ Sorry, something went wrong. Try again?',
                    timestamp: new Date()
                }];
            });
        } finally {
            setLoading(false);
        }
    };

    const handleVideoSelect = (video) => {
        const videoUrl = `https://www.youtube.com/watch?v=${video.id}`;

        // Track video cloned from wizard event
        posthog.capture('video_cloned_from_wizard', {
            video_id: video.id,
            video_title: video.title,
            channel_title: video.channelTitle,
            views: video.views,
            outlier_score: video.outlierScore,
            research_query: researchData?.query || '',
        });

        if (onSelectVideo) {
            onSelectVideo(videoUrl, researchData?.query || '');
        }
    };

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            height: 'calc(100vh - 200px)',
            minHeight: '500px',
            background: 'white',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden'
        }}>
            {/* Header */}
            <div style={{
                padding: '20px 24px',
                borderBottom: '1px solid #e5e7eb',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <i className="fa-solid fa-wand-sparkles"></i>
                            Blueprint Wizard
                        </h2>
                        <p style={{ fontSize: '13px', opacity: 0.9, margin: '4px 0 0 0' }}>
                            AI-powered video ideation assistant
                        </p>
                    </div>
                    <button
                        onClick={onSwitchToManual}
                        style={{
                            padding: '8px 16px',
                            fontSize: '13px',
                            fontWeight: '600',
                            background: 'rgba(255,255,255,0.2)',
                            color: 'white',
                            border: '1px solid rgba(255,255,255,0.3)',
                            borderRadius: '8px',
                            cursor: 'pointer'
                        }}
                    >
                        <i className="fa-solid fa-sliders" style={{ marginRight: '6px' }}></i>
                        Manual Mode
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
            }}>
                {messages.map((msg, i) => (
                    <MessageBubble
                        key={i}
                        message={msg}
                        onVideoSelect={handleVideoSelect}
                    />
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} style={{
                padding: '16px 24px',
                borderTop: '1px solid #e5e7eb',
                background: '#f9fafb'
            }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="I want to create a video about..."
                        disabled={loading}
                        style={{
                            flex: 1,
                            padding: '14px 18px',
                            fontSize: '15px',
                            border: '2px solid #e5e7eb',
                            borderRadius: '12px',
                            outline: 'none',
                            transition: 'border-color 0.2s'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#667eea'}
                        onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        style={{
                            padding: '14px 24px',
                            fontSize: '15px',
                            fontWeight: '600',
                            background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        {loading ? (
                            <i className="fa-solid fa-circle-notch fa-spin"></i>
                        ) : (
                            <i className="fa-solid fa-paper-plane"></i>
                        )}
                        {loading ? 'Researching...' : 'Send'}
                    </button>
                </div>
                <div style={{ marginTop: '8px', fontSize: '12px', color: '#9ca3af' }}>
                    Try: "productivity tips for entrepreneurs" or "cooking hacks tiktok style"
                </div>
            </form>
        </div>
    );
}

// Message Bubble Component
function MessageBubble({ message, onVideoSelect }) {
    const isUser = message.type === 'user';
    const isResearch = message.isResearch;

    if (isUser) {
        return (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{
                    maxWidth: '70%',
                    padding: '14px 18px',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    borderRadius: '18px 18px 4px 18px',
                    fontSize: '14px',
                    lineHeight: '1.5'
                }}>
                    {message.content}
                </div>
            </div>
        );
    }

    if (isResearch && typeof message.content === 'object') {
        return <ResearchCard data={message.content} onVideoSelect={onVideoSelect} />;
    }

    return (
        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
                maxWidth: '85%',
                padding: '14px 18px',
                background: '#f3f4f6',
                color: '#374151',
                borderRadius: '18px 18px 18px 4px',
                fontSize: '14px',
                lineHeight: '1.5'
            }}>
                {message.isThinking && (
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: '8px' }}></i>
                )}
                {message.content}
            </div>
        </div>
    );
}

// Research Results Card
function ResearchCard({ data, onVideoSelect }) {
    if (!data.success) {
        return (
            <div style={{
                padding: '16px',
                background: '#fef2f2',
                borderRadius: '12px',
                color: '#991b1b',
                fontSize: '14px'
            }}>
                ❌ {data.error || 'Something went wrong'}
            </div>
        );
    }

    return (
        <div style={{
            background: '#f9fafb',
            borderRadius: '16px',
            padding: '20px',
            border: '1px solid #e5e7eb'
        }}>
            {/* AI Advice */}
            {data.advice && data.advice.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className="fa-solid fa-lightbulb" style={{ color: '#f59e0b' }}></i>
                        Quick Tips
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {data.advice.map((tip, i) => (
                            <div key={i} style={{
                                padding: '10px 14px',
                                background: 'white',
                                borderRadius: '8px',
                                fontSize: '13px',
                                color: '#374151',
                                borderLeft: '3px solid #667eea'
                            }}>
                                {tip}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Suggested Title & Hook */}
            {(data.suggestedTitle || data.suggestedHook) && (
                <div style={{ marginBottom: '20px', padding: '16px', background: 'linear-gradient(135deg, #eff6ff 0%, #faf5ff 100%)', borderRadius: '12px' }}>
                    {data.suggestedTitle && (
                        <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontSize: '11px', fontWeight: '700', color: '#6366f1', marginBottom: '4px', textTransform: 'uppercase' }}>Suggested Title</div>
                            <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827' }}>{data.suggestedTitle}</div>
                        </div>
                    )}
                    {data.suggestedHook && (
                        <div>
                            <div style={{ fontSize: '11px', fontWeight: '700', color: '#8b5cf6', marginBottom: '4px', textTransform: 'uppercase' }}>Opening Hook</div>
                            <div style={{ fontSize: '14px', color: '#374151', fontStyle: 'italic' }}>"{data.suggestedHook}"</div>
                        </div>
                    )}
                </div>
            )}

            {/* Trending Keywords */}
            {data.keywords && data.keywords.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className="fa-solid fa-hashtag" style={{ color: '#2563eb' }}></i>
                        Trending Keywords
                    </h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {data.keywords.map((kw, i) => (
                            <div key={i} style={{
                                padding: '8px 14px',
                                background: 'white',
                                borderRadius: '20px',
                                fontSize: '13px',
                                fontWeight: '500',
                                color: '#374151',
                                border: '1px solid #e5e7eb',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}>
                                {kw.keyword}
                                <span style={{
                                    fontSize: '10px',
                                    padding: '2px 6px',
                                    borderRadius: '10px',
                                    background: kw.volume === 'Very High' ? '#dcfce7' : kw.volume === 'High' ? '#dbeafe' : '#f3f4f6',
                                    color: kw.volume === 'Very High' ? '#166534' : kw.volume === 'High' ? '#1e40af' : '#6b7280',
                                    fontWeight: '600'
                                }}>
                                    {kw.trend} {kw.volume}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Outlier Videos */}
            {data.outliers && data.outliers.length > 0 && (
                <div>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className="fa-solid fa-fire" style={{ color: '#ef4444' }}></i>
                        Viral Videos to Learn From
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {data.outliers.map((video, i) => (
                            <div key={i} style={{
                                display: 'flex',
                                gap: '12px',
                                padding: '12px',
                                background: 'white',
                                borderRadius: '12px',
                                border: '1px solid #e5e7eb',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = '#667eea';
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = '#e5e7eb';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }}
                                onClick={() => onVideoSelect(video)}
                            >
                                <img
                                    src={video.thumbnail}
                                    alt=""
                                    style={{
                                        width: '120px',
                                        height: '68px',
                                        borderRadius: '8px',
                                        objectFit: 'cover'
                                    }}
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: '#111827',
                                        marginBottom: '4px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {video.title}
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '6px' }}>
                                        {video.channelTitle}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <span style={{
                                            fontSize: '11px',
                                            padding: '2px 8px',
                                            background: '#f3f4f6',
                                            borderRadius: '4px',
                                            fontWeight: '600',
                                            color: '#374151'
                                        }}>
                                            {(video.views / 1000000).toFixed(1)}M views
                                        </span>
                                        <span style={{
                                            fontSize: '11px',
                                            padding: '2px 8px',
                                            background: '#fef2f2',
                                            borderRadius: '4px',
                                            fontWeight: '600',
                                            color: '#dc2626'
                                        }}>
                                            🔥 {video.outlierScore}x Outlier
                                        </span>
                                    </div>
                                </div>
                                <button
                                    style={{
                                        alignSelf: 'center',
                                        padding: '8px 12px',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: '6px' }}></i>
                                    Clone
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
