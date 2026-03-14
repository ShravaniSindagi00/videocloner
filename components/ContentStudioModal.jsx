'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { generateContentVariations, saveVariation } from '@/lib/content-studio';
import { saveIdea } from '@/lib/idea-inbox';
import { Storage } from '@/lib/storage';
import posthog from 'posthog-js';

export default function ContentStudioModal({ isOpen, onClose, initialIdea = '' }) {
    const [idea, setIdea] = useState(initialIdea);
    const [variations, setVariations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedPlatforms, setSelectedPlatforms] = useState(['youtube', 'instagram', 'tiktok']);
    const [selectedTones, setSelectedTones] = useState(['professional', 'casual']);
    const [useMyStyle, setUseMyStyle] = useState(true);

    // Sync idea state when initialIdea changes (e.g. from RSS)
    useEffect(() => {
        if (initialIdea) {
            setIdea(initialIdea);
        }
    }, [initialIdea]);

    const platforms = [
        { id: 'youtube', label: 'YouTube', icon: 'fa-youtube', color: '#dc2626' },
        { id: 'instagram', label: 'Instagram', icon: 'fa-instagram', color: '#db2777' },
        { id: 'tiktok', label: 'TikTok', icon: 'fa-tiktok', color: '#000000' },
        { id: 'twitter', label: 'Twitter', icon: 'fa-twitter', color: '#1da1f2' }
    ];

    const tones = [
        { id: 'professional', label: 'Professional', icon: 'fa-briefcase' },
        { id: 'casual', label: 'Casual', icon: 'fa-comment' },
        { id: 'energetic', label: 'Energetic', icon: 'fa-bolt' },
        { id: 'friendly', label: 'Friendly', icon: 'fa-smile' },
        { id: 'formal', label: 'Formal', icon: 'fa-user-tie' }
    ];

    const togglePlatform = (platformId) => {
        setSelectedPlatforms(prev =>
            prev.includes(platformId)
                ? prev.filter(p => p !== platformId)
                : [...prev, platformId]
        );
    };

    const toggleTone = (toneId) => {
        setSelectedTones(prev =>
            prev.includes(toneId)
                ? prev.filter(t => t !== toneId)
                : [...prev, toneId]
        );
    };

    const handleGenerate = async () => {
        if (!idea.trim()) {
            toast.warning('Please enter a content idea');
            return;
        }

        if (selectedPlatforms.length === 0) {
            toast.warning('Please select at least one platform');
            return;
        }

        setLoading(true);

        try {
            const userStyles = Storage.get('sa_styles', []);
            const primaryStyle = userStyles.length > 0 && useMyStyle ? userStyles[0].prompt : null;

            const result = await generateContentVariations(idea, {
                platforms: selectedPlatforms,
                tones: selectedTones,
                count: 5,
                userStyle: primaryStyle,
                includeHashtags: true,
                includeCTA: true
            });

            if (result.success) {
                setVariations(result.variations);
                result.variations.forEach(v => saveVariation(v));

                // Track content variations generated event
                posthog.capture('content_variations_generated', {
                    idea_length: idea.length,
                    platforms: selectedPlatforms,
                    tones: selectedTones,
                    variations_count: result.variations.length,
                    used_custom_style: useMyStyle,
                });
            } else {
                toast.error('Failed to generate variations. Please try again.');
            }
        } catch (error) {
            console.error('Generation error:', error);
            posthog.captureException(error);
            toast.error('An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToInbox = (variation) => {
        const content = `${variation.title}\n\n${variation.content}${variation.hashtags ? '\n\n' + variation.hashtags.join(' ') : ''}${variation.cta ? '\n\n' + variation.cta : ''}`;

        saveIdea({
            content,
            platform: variation.platform,
            category: 'content-studio',
            tags: [variation.tone, variation.format]
        });

        // Track content saved to inbox event
        posthog.capture('content_saved_to_inbox', {
            platform: variation.platform,
            tone: variation.tone,
            format: variation.format,
            has_hashtags: Boolean(variation.hashtags?.length),
            has_cta: Boolean(variation.cta),
        });

        toast.success('Saved to Idea Inbox!');
    };

    const platformColors = {
        youtube: '#dc2626',
        instagram: '#db2777',
        tiktok: '#000000',
        twitter: '#1da1f2'
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '12px',
                maxWidth: '1000px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'auto'
            }}>
                {/* Header */}
                <div style={{
                    padding: '24px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f9fafb'
                }}>
                    <div>
                        <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                            🎨 AI Content Studio
                        </h3>
                        <div style={{ fontSize: '14px', color: '#6b7280' }}>
                            Generate multiple variations from one idea
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'transparent',
                            color: '#9ca3af',
                            cursor: 'pointer',
                            fontSize: '18px'
                        }}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                {variations.length === 0 ? (
                    <div style={{ padding: '24px' }}>
                        {/* Input */}
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Content Idea
                            </label>
                            <textarea
                                value={idea}
                                onChange={(e) => setIdea(e.target.value)}
                                placeholder="Enter your content idea... (e.g., '5 tips for better productivity')"
                                rows={3}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    resize: 'vertical',
                                    fontFamily: 'inherit'
                                }}
                            />
                        </div>

                        {/* Platform Selection */}
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                Target Platforms
                            </label>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                                {platforms.map(platform => (
                                    <button
                                        key={platform.id}
                                        onClick={() => togglePlatform(platform.id)}
                                        style={{
                                            padding: '14px',
                                            border: selectedPlatforms.includes(platform.id) ? `2px solid ${platform.color}` : '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            background: selectedPlatforms.includes(platform.id) ? platform.color + '10' : 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        <i className={`fa-brands ${platform.icon}`} style={{ fontSize: '24px', color: platform.color }}></i>
                                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#374151' }}>
                                            {platform.label}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Tone Selection */}
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                Tones to Generate
                            </label>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {tones.map(tone => (
                                    <button
                                        key={tone.id}
                                        onClick={() => toggleTone(tone.id)}
                                        style={{
                                            padding: '10px 16px',
                                            border: selectedTones.includes(tone.id) ? '2px solid #2563eb' : '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            background: selectedTones.includes(tone.id) ? '#eff6ff' : 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            color: selectedTones.includes(tone.id) ? '#2563eb' : '#6b7280'
                                        }}
                                    >
                                        <i className={`fa-solid ${tone.icon}`}></i>
                                        {tone.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* My Style Toggle */}
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={useMyStyle}
                                    onChange={(e) => setUseMyStyle(e.target.checked)}
                                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                />
                                <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Use &quot;My Style&quot; preferences
                                </span>
                            </label>
                        </div>

                        {/* Generate Button */}
                        <button
                            onClick={handleGenerate}
                            disabled={loading || !idea.trim() || selectedPlatforms.length === 0}
                            style={{
                                width: '100%',
                                padding: '14px',
                                fontSize: '15px',
                                fontWeight: '600',
                                color: 'white',
                                background: loading || !idea.trim() ? '#9ca3af' : '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: loading || !idea.trim() ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '10px'
                            }}
                        >
                            {loading ? (
                                <>
                                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                                    Generating Variations...
                                </>
                            ) : (
                                <>
                                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                                    Generate {selectedPlatforms.length * selectedTones.length > 5 ? '5' : selectedPlatforms.length * selectedTones.length} Variations
                                </>
                            )}
                        </button>
                    </div>
                ) : (
                    <div style={{ padding: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827' }}>
                                ✨ {variations.length} Variations Generated
                            </div>
                            <button
                                onClick={() => setVariations([])}
                                style={{
                                    padding: '8px 14px',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    color: '#6b7280',
                                    background: 'white',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <i className="fa-solid fa-arrow-left" style={{ marginRight: '6px' }}></i>
                                New Idea
                            </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(450px, 1fr))', gap: '16px' }}>
                            {variations.map((variation, i) => (
                                <div
                                    key={variation.id}
                                    style={{
                                        padding: '18px',
                                        background: '#f9fafb',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '12px'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <i
                                                className={`fa-brands fa-${variation.platform}`}
                                                style={{ fontSize: '20px', color: platformColors[variation.platform] }}
                                            ></i>
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', textTransform: 'capitalize' }}>
                                                    {variation.platform}
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#6b7280', textTransform: 'capitalize' }}>
                                                    {variation.tone} • {variation.format}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginBottom: '10px' }}>
                                        {variation.title}
                                    </div>

                                    <div style={{
                                        fontSize: '13px',
                                        color: '#4b5563',
                                        lineHeight: '1.6',
                                        marginBottom: '12px',
                                        maxHeight: '120px',
                                        overflowY: 'auto',
                                        whiteSpace: 'pre-wrap'
                                    }}>
                                        {variation.content}
                                    </div>

                                    {variation.hashtags && variation.hashtags.length > 0 && (
                                        <div style={{ fontSize: '12px', color: '#3b82f6', marginBottom: '8px' }}>
                                            {variation.hashtags.join(' ')}
                                        </div>
                                    )}

                                    {variation.cta && (
                                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#2563eb', marginBottom: '12px' }}>
                                            📣 {variation.cta}
                                        </div>
                                    )}

                                    <button
                                        onClick={() => handleSaveToInbox(variation)}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: '#2563eb',
                                            background: 'white',
                                            border: '1px solid #2563eb',
                                            borderRadius: '6px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <i className="fa-solid fa-inbox" style={{ marginRight: '6px' }}></i>
                                        Save to Inbox
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
