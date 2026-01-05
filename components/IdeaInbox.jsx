'use client';

import { useState, useEffect } from 'react';
import { saveIdea, getIdeas, deleteIdea } from '@/lib/idea-inbox';

export default function IdeaInbox({ isOpen, onToggle }) {
    const [content, setContent] = useState('');
    const [platform, setPlatform] = useState('all');
    const [category, setCategory] = useState('');
    const [recentIdeas, setRecentIdeas] = useState([]);
    const [isExpanded, setIsExpanded] = useState(true);
    const [isMinimized, setIsMinimized] = useState(true); // Start minimized by default
    const [showTooltip, setShowTooltip] = useState(false);

    useEffect(() => {
        loadRecentIdeas();
    }, []);

    const loadRecentIdeas = async () => {
        const ideas = await getIdeas();
        setRecentIdeas(ideas.slice(0, 5));
    };

    const handleSave = () => {
        if (!content.trim()) return;

        saveIdea({
            content,
            platform,
            category,
            tags: extractTags(content)
        });

        setContent('');
        setCategory('');
        loadRecentIdeas();
    };

    const extractTags = (text) => {
        const hashtagRegex = /#(\w+)/g;
        const matches = text.match(hashtagRegex);
        return matches ? matches.map(tag => tag.slice(1)) : [];
    };

    const handleDelete = (ideaId) => {
        deleteIdea(ideaId);
        loadRecentIdeas();
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && e.ctrlKey) {
            handleSave();
        }
    };

    const platformIcons = {
        all: 'fa-globe',
        youtube: 'fa-youtube',
        instagram: 'fa-instagram',
        tiktok: 'fa-tiktok'
    };

    const platformColors = {
        all: '#6b7280',
        youtube: '#dc2626',
        instagram: '#db2777',
        tiktok: '#000000'
    };

    if (!isOpen) return null;

    // Minimized sticky view
    if (isMinimized) {
        return (
            <div style={{
                position: 'fixed',
                right: '20px',
                bottom: '20px',
                zIndex: 100,
                animation: 'slideIn 0.3s ease'
            }}>
                <button
                    onClick={() => setIsMinimized(false)}
                    onMouseEnter={(e) => {
                        setShowTooltip(true);
                        e.currentTarget.style.transform = 'scale(1.1)';
                        e.currentTarget.style.boxShadow = '0 12px 32px rgba(245, 158, 11, 0.5)';
                    }}
                    onMouseLeave={(e) => {
                        setShowTooltip(false);
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(245, 158, 11, 0.4)';
                    }}
                    style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                        border: 'none',
                        color: 'white',
                        fontSize: '24px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 24px rgba(245, 158, 11, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        position: 'relative'
                    }}
                >
                    <i className="fa-solid fa-lightbulb"></i>
                    {recentIdeas.length > 0 && (
                        <div style={{
                            position: 'absolute',
                            top: '-4px',
                            right: '-4px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#dc2626',
                            color: 'white',
                            fontSize: '11px',
                            fontWeight: '700',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '2px solid white'
                        }}>
                            {recentIdeas.length}
                        </div>
                    )}
                </button>

                {/* Tooltip */}
                {showTooltip && (
                    <div style={{
                        position: 'absolute',
                        right: '70px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: '#1f2937',
                        color: 'white',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '500',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                        pointerEvents: 'none',
                        animation: 'fadeIn 0.2s ease'
                    }}>
                        Idea Inbox
                        <div style={{
                            position: 'absolute',
                            right: '-6px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            width: 0,
                            height: 0,
                            borderTop: '6px solid transparent',
                            borderBottom: '6px solid transparent',
                            borderLeft: '6px solid #1f2937'
                        }}></div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div style={{
            position: 'fixed',
            right: 0,
            top: 0,
            bottom: 0,
            width: '360px',
            background: 'white',
            borderLeft: '1px solid #e5e7eb',
            boxShadow: '-4px 0 20px rgba(0,0,0,0.08)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 100,
            animation: 'slideInRight 0.3s ease'
        }}>
            {/* Header */}
            <div style={{
                padding: '20px 24px',
                borderBottom: '1px solid #e5e7eb',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f9fafb'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="fa-solid fa-lightbulb" style={{ fontSize: '20px', color: '#f59e0b' }}></i>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', margin: 0 }}>
                        Idea Inbox
                    </h3>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => setIsMinimized(true)}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'white',
                            color: '#6b7280',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                        title="Minimize"
                    >
                        <i className="fa-solid fa-minus"></i>
                    </button>
                    <button
                        onClick={onToggle}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'white',
                            color: '#6b7280',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                        title="Close"
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            {/* Quick Capture Form */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Quick idea... (Ctrl+Enter to save)"
                    style={{
                        width: '100%',
                        minHeight: '80px',
                        padding: '12px',
                        fontSize: '14px',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        outline: 'none',
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        marginBottom: '12px'
                    }}
                />

                {/* Platform Selector */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    {['all', 'youtube', 'instagram', 'tiktok'].map(p => (
                        <button
                            key={p}
                            onClick={() => setPlatform(p)}
                            style={{
                                flex: 1,
                                padding: '8px',
                                border: platform === p ? '2px solid #2563eb' : '1px solid #e5e7eb',
                                borderRadius: '6px',
                                background: platform === p ? '#eff6ff' : 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                fontSize: '13px',
                                fontWeight: '500',
                                color: platform === p ? '#2563eb' : '#6b7280',
                                textTransform: 'capitalize'
                            }}
                        >
                            <i className={`fa-brands ${platformIcons[p]}`} style={{ color: platformColors[p] }}></i>
                        </button>
                    ))}
                </div>

                {/* Optional Category */}
                <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category (optional)"
                    style={{
                        width: '100%',
                        padding: '10px 12px',
                        fontSize: '13px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        outline: 'none',
                        marginBottom: '12px'
                    }}
                />

                <button
                    onClick={handleSave}
                    disabled={!content.trim()}
                    style={{
                        width: '100%',
                        padding: '10px',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: 'white',
                        background: content.trim() ? '#2563eb' : '#9ca3af',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: content.trim() ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                    }}
                >
                    <i className="fa-solid fa-plus"></i>
                    Save Idea
                </button>
            </div>

            {/* Recent Ideas */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 24px'
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px'
                }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>
                        Recent Ideas
                    </div>
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#6b7280',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        <i className={`fa-solid fa-chevron-${isExpanded ? 'up' : 'down'}`}></i>
                    </button>
                </div>

                {isExpanded && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {recentIdeas.length === 0 ? (
                            <div style={{
                                textAlign: 'center',
                                padding: '40px 20px',
                                color: '#9ca3af',
                                fontSize: '14px'
                            }}>
                                <i className="fa-regular fa-lightbulb" style={{ fontSize: '32px', marginBottom: '12px', display: 'block' }}></i>
                                No ideas yet. Start capturing!
                            </div>
                        ) : (
                            recentIdeas.map(idea => (
                                <div
                                    key={idea.id}
                                    style={{
                                        padding: '12px',
                                        background: '#f9fafb',
                                        border: '1px solid #f3f4f6',
                                        borderRadius: '8px',
                                        fontSize: '13px',
                                        position: 'relative'
                                    }}
                                >
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'flex-start',
                                        marginBottom: '6px'
                                    }}>
                                        <i
                                            className={`fa-brands ${platformIcons[idea.platform]}`}
                                            style={{
                                                color: platformColors[idea.platform],
                                                fontSize: '14px'
                                            }}
                                        ></i>
                                        <button
                                            onClick={() => handleDelete(idea.id)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#9ca3af',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                padding: '2px'
                                            }}
                                        >
                                            <i className="fa-solid fa-trash"></i>
                                        </button>
                                    </div>
                                    <div style={{ color: '#374151', marginBottom: '6px', lineHeight: '1.4' }}>
                                        {idea.content}
                                    </div>
                                    {idea.category && (
                                        <div style={{
                                            display: 'inline-block',
                                            padding: '3px 8px',
                                            background: '#e5e7eb',
                                            borderRadius: '4px',
                                            fontSize: '11px',
                                            color: '#6b7280',
                                            fontWeight: '500'
                                        }}>
                                            {idea.category}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 24px',
                borderTop: '1px solid #e5e7eb',
                background: '#f9fafb'
            }}>
                <a
                    href="/drafts"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#2563eb',
                        textDecoration: 'none',
                        padding: '8px'
                    }}
                >
                    View All in Draft Board
                    <i className="fa-solid fa-arrow-right"></i>
                </a>
            </div>
        </div>
    );
}
