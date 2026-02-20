'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { improveContent, generateHashtags, generateCTA } from '@/lib/content-improver';

export default function AIToolbar({ content, onContentChange, platform }) {
    const [loading, setLoading] = useState(false);
    const [action, setAction] = useState(null);

    const handleAction = async (actionType, options = {}) => {
        setLoading(true);
        setAction(actionType);

        try {
            const result = await improveContent(content, actionType, options);
            if (result.success) {
                onContentChange(result.content);
            } else {
                toast.error('Failed to improve content. Please try again.');
            }
        } catch (error) {
            console.error('AI action error:', error);
            toast.error('An error occurred. Please try again.');
        } finally {
            setLoading(false);
            setAction(null);
        }
    };

    const handleHashtags = async () => {
        setLoading(true);
        setAction('hashtags');

        try {
            const result = await generateHashtags(content, platform, 5);
            if (result.success && result.hashtags.length > 0) {
                const hashtagText = '\n\n' + result.hashtags.join(' ');
                onContentChange(content + hashtagText);
            }
        } catch (error) {
            console.error('Hashtag error:', error);
        } finally {
            setLoading(false);
            setAction(null);
        }
    };

    const handleCTA = async () => {
        setLoading(true);
        setAction('cta');

        try {
            const result = await generateCTA(content, platform);
            if (result.success) {
                onContentChange(content + '\n\n' + result.cta);
            }
        } catch (error) {
            console.error('CTA error:', error);
        } finally {
            setLoading(false);
            setAction(null);
        }
    };

    const tones = [
        { id: 'professional', label: 'Professional', icon: 'fa-briefcase' },
        { id: 'casual', label: 'Casual', icon: 'fa-comment' },
        { id: 'friendly', label: 'Friendly', icon: 'fa-smile' },
        { id: 'energetic', label: 'Energetic', icon: 'fa-bolt' },
        { id: 'formal', label: 'Formal', icon: 'fa-user-tie' }
    ];

    const quickActions = [
        { id: 'improve', label: 'Improve', icon: 'fa-wand-magic-sparkles' },
        { id: 'shorten', label: 'Shorten', icon: 'fa-compress' },
        { id: 'expand', label: 'Expand', icon: 'fa-expand' },
        { id: 'fix_grammar', label: 'Fix Grammar', icon: 'fa-spell-check' },
        { id: 'add_hook', label: 'Add Hook', icon: 'fa-fish-fins' },
        { id: 'add_emojis', label: 'Add Emojis', icon: 'fa-face-smile' }
    ];

    return (
        <div style={{
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '12px',
            marginTop: '12px'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <i className="fa-solid fa-robot" style={{ color: '#2563eb', fontSize: '16px' }}></i>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                    AI Assistant
                </span>
                {loading && (
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ color: '#2563eb', fontSize: '12px', marginLeft: 'auto' }}></i>
                )}
            </div>

            {/* Quick Actions */}
            <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Quick Actions
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {quickActions.map(qa => (
                        <button
                            key={qa.id}
                            onClick={() => handleAction(qa.id)}
                            disabled={loading || !content}
                            style={{
                                padding: '6px 12px',
                                fontSize: '12px',
                                fontWeight: '500',
                                color: loading && action === qa.id ? '#2563eb' : '#374151',
                                background: loading && action === qa.id ? '#eff6ff' : 'white',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                cursor: loading || !content ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                opacity: loading || !content ? 0.5 : 1
                            }}
                        >
                            <i className={`fa-solid ${qa.icon}`} style={{ fontSize: '11px' }}></i>
                            {qa.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tone */}
            <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Change Tone
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {tones.map(tone => (
                        <button
                            key={tone.id}
                            onClick={() => handleAction('tone', { tone: tone.id })}
                            disabled={loading || !content}
                            style={{
                                padding: '6px 12px',
                                fontSize: '12px',
                                fontWeight: '500',
                                color: loading && action === 'tone' ? '#2563eb' : '#374151',
                                background: 'white',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                cursor: loading || !content ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                opacity: loading || !content ? 0.5 : 1
                            }}
                        >
                            <i className={`fa-solid ${tone.icon}`} style={{ fontSize: '11px' }}></i>
                            {tone.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Additional */}
            <div>
                <div style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Add To Post
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                        onClick={handleHashtags}
                        disabled={loading || !content}
                        style={{
                            flex: 1,
                            padding: '8px 12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: 'white',
                            background: loading && action === 'hashtags' ? '#3b82f6' : '#2563eb',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: loading || !content ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            opacity: loading || !content ? 0.5 : 1
                        }}
                    >
                        <i className="fa-solid fa-hashtag"></i>
                        Generate Hashtags
                    </button>
                    <button
                        onClick={handleCTA}
                        disabled={loading || !content}
                        style={{
                            flex: 1,
                            padding: '8px 12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: 'white',
                            background: loading && action === 'cta' ? '#3b82f6' : '#2563eb',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: loading || !content ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            opacity: loading || !content ? 0.5 : 1
                        }}
                    >
                        <i className="fa-solid fa-bullhorn"></i>
                        Add CTA
                    </button>
                </div>
            </div>
        </div>
    );
}
