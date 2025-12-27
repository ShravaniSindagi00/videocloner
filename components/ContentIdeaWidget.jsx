'use client';

import { useState, useEffect } from 'react';
import { generateContentIdeas, generateQuestionPrompts } from '@/lib/content-idea-generator';
import { saveIdea } from '@/lib/idea-inbox';

export default function ContentIdeaWidget({ niche = 'general', onIdeaSelect }) {
    const [ideas, setIdeas] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('ideas');
    const [isMinimized, setIsMinimized] = useState(true); // Start minimized by default
    const [showTooltip, setShowTooltip] = useState(false);

    const loadIdeas = async () => {
        setLoading(true);
        try {
            const result = await generateContentIdeas({
                niche,
                platform: 'all',
                count: 5
            });

            if (result.success) {
                setIdeas(result.ideas);
            }
        } catch (error) {
            console.error('Failed to load ideas:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadQuestions = async () => {
        setLoading(true);
        try {
            const result = await generateQuestionPrompts(niche);
            if (result.success) {
                setQuestions(result.questions);
            }
        } catch (error) {
            console.error('Failed to load questions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToInbox = (idea) => {
        saveIdea({
            content: `${idea.title}\n\n${idea.description}`,
            platform: 'all',
            category: idea.type,
            tags: [idea.type, idea.estimatedEngagement]
        });
        alert('Idea saved to Inbox!');
    };

    const handleSaveQuestion = (question) => {
        saveIdea({
            content: question,
            platform: 'all',
            category: 'question',
            tags: ['engagement', 'question']
        });
        alert('Question saved to Inbox!');
    };

    const typeColors = {
        tutorial: '#3b82f6',
        tips: '#10b981',
        'behind-the-scenes': '#f59e0b',
        trending: '#ef4444',
        educational: '#6366f1',
        entertainment: '#ec4899'
    };

    const engagementIcons = {
        high: { icon: 'fa-fire', color: '#ef4444' },
        medium: { icon: 'fa-chart-line', color: '#f59e0b' },
        low: { icon: 'fa-circle', color: '#6b7280' }
    };

    // Minimized view
    if (isMinimized) {
        return (
            <div style={{
                position: 'fixed',
                bottom: '90px',
                right: '20px',
                zIndex: 99
            }}>
                <button
                    onClick={() => setIsMinimized(false)}
                    onMouseEnter={(e) => {
                        setShowTooltip(true);
                        e.currentTarget.style.transform = 'scale(1.1)';
                        e.currentTarget.style.boxShadow = '0 12px 32px rgba(37, 99, 235, 0.5)';
                    }}
                    onMouseLeave={(e) => {
                        setShowTooltip(false);
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(37, 99, 235, 0.4)';
                    }}
                    style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                        border: 'none',
                        color: 'white',
                        fontSize: '24px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 24px rgba(37, 99, 235, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        position: 'relative'
                    }}
                >
                    <i className="fa-solid fa-wand-magic-sparkles"></i>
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
                        Content Ideas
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
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            overflow: 'hidden'
        }}>
            {/* Header */}
            <div style={{
                padding: '20px',
                borderBottom: '1px solid #e5e7eb',
                background: '#f9fafb'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fa-solid fa-lightbulb" style={{ fontSize: '20px', color: '#f59e0b' }}></i>
                        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', margin: 0 }}>
                            Content Ideas
                        </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={activeTab === 'ideas' ? loadIdeas : loadQuestions}
                            disabled={loading}
                            style={{
                                padding: '8px 14px',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#2563eb',
                                background: '#eff6ff',
                                border: '1px solid #2563eb',
                                borderRadius: '6px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            {loading ? (
                                <>
                                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                                    Generate {activeTab === 'ideas' ? 'Ideas' : 'Questions'}
                                </>
                            )}
                        </button>
                        <button
                            onClick={() => setIsMinimized(true)}
                            style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '6px',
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
                    </div>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => setActiveTab('ideas')}
                        style={{
                            flex: 1,
                            padding: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            color: activeTab === 'ideas' ? '#2563eb' : '#6b7280',
                            background: activeTab === 'ideas' ? '#eff6ff' : 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        <i className="fa-solid fa-star" style={{ marginRight: '6px' }}></i>
                        Content Ideas
                    </button>
                    <button
                        onClick={() => setActiveTab('questions')}
                        style={{
                            flex: 1,
                            padding: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            color: activeTab === 'questions' ? '#2563eb' : '#6b7280',
                            background: activeTab === 'questions' ? '#eff6ff' : 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        <i className="fa-solid fa-question-circle" style={{ marginRight: '6px' }}></i>
                        Questions
                    </button>
                </div>
            </div>

            {/* Content */}
            <div style={{ padding: '16px', maxHeight: '400px', overflowY: 'auto' }}>
                {activeTab === 'ideas' ? (
                    ideas.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                            <i className="fa-regular fa-lightbulb" style={{ fontSize: '48px', marginBottom: '12px', display: 'block', opacity: 0.3 }}></i>
                            <div style={{ fontSize: '14px' }}>
                                Click "Generate Ideas" to get AI-powered content suggestions
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {ideas.map(idea => (
                                <div
                                    key={idea.id}
                                    style={{
                                        padding: '14px',
                                        background: '#f9fafb',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        transition: 'all 0.15s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#f3f4f6';
                                        e.currentTarget.style.borderColor = '#d1d5db';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = '#f9fafb';
                                        e.currentTarget.style.borderColor = '#e5e7eb';
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                        <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827', flex: 1 }}>
                                            {idea.title}
                                        </div>
                                        <i
                                            className={`fa-solid ${engagementIcons[idea.estimatedEngagement]?.icon}`}
                                            style={{
                                                color: engagementIcons[idea.estimatedEngagement]?.color,
                                                fontSize: '14px',
                                                marginLeft: '8px'
                                            }}
                                            title={`${idea.estimatedEngagement} engagement potential`}
                                        ></i>
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '10px', lineHeight: '1.5' }}>
                                        {idea.description}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div
                                            style={{
                                                display: 'inline-block',
                                                padding: '4px 10px',
                                                background: typeColors[idea.type] + '15',
                                                color: typeColors[idea.type],
                                                borderRadius: '6px',
                                                fontSize: '11px',
                                                fontWeight: '600',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {idea.type.replace('-', ' ')}
                                        </div>
                                        <button
                                            onClick={() => handleSaveToInbox(idea)}
                                            style={{
                                                padding: '6px 12px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                color: '#2563eb',
                                                background: 'white',
                                                border: '1px solid #2563eb',
                                                borderRadius: '6px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            <i className="fa-solid fa-plus" style={{ marginRight: '4px' }}></i>
                                            Save to Inbox
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    questions.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                            <i className="fa-regular fa-comment-dots" style={{ fontSize: '48px', marginBottom: '12px', display: 'block', opacity: 0.3 }}></i>
                            <div style={{ fontSize: '14px' }}>
                                Click "Generate Questions" to get engagement prompts
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {questions.map((question, i) => (
                                <div
                                    key={i}
                                    style={{
                                        padding: '12px',
                                        background: '#f9fafb',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '12px'
                                    }}
                                >
                                    <div style={{ fontSize: '13px', color: '#374151', flex: 1 }}>
                                        <i className="fa-solid fa-circle-question" style={{ color: '#3b82f6', marginRight: '8px' }}></i>
                                        {question}
                                    </div>
                                    <button
                                        onClick={() => handleSaveQuestion(question)}
                                        style={{
                                            padding: '6px 10px',
                                            fontSize: '12px',
                                            fontWeight: '600',
                                            color: '#2563eb',
                                            background: 'white',
                                            border: '1px solid #2563eb',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        <i className="fa-solid fa-plus"></i>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </div>
        </div >
    );
}
