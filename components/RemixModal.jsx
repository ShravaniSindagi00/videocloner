'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { remixContent } from '@/lib/remix-engine';
import { saveIdea } from '@/lib/idea-inbox';
import posthog from 'posthog-js';

export default function RemixModal({ content, isOpen, onClose, sourceType = 'text' }) {
    const [mode, setMode] = useState('platform');
    const [loading, setLoading] = useState(false);
    const [remixedContent, setRemixedContent] = useState(null);

    // Mode options
    const [fromPlatform, setFromPlatform] = useState('youtube');
    const [toPlatform, setToPlatform] = useState('tiktok');
    const [selectedTone, setSelectedTone] = useState('professional');
    const [lengthOption, setLengthOption] = useState('shorten');
    const [customInstructions, setCustomInstructions] = useState('');

    const platforms = [
        { id: 'youtube', label: 'YouTube', icon: 'fa-youtube', color: '#dc2626' },
        { id: 'instagram', label: 'Instagram', icon: 'fa-instagram', color: '#db2777' },
        { id: 'tiktok', label: 'TikTok', icon: 'fa-tiktok', color: '#000000' },
        { id: 'twitter', label: 'Twitter', icon: 'fa-twitter', color: '#1da1f2' }
    ];

    const tones = [
        { id: 'professional', label: 'Professional', icon: 'fa-briefcase' },
        { id: 'casual', label: 'Casual', icon: 'fa-comment' },
        { id: 'friendly', label: 'Friendly', icon: 'fa-smile' },
        { id: 'energetic', label: 'Energetic', icon: 'fa-bolt' },
        { id: 'formal', label: 'Formal', icon: 'fa-user-tie' }
    ];

    const handleRemix = async () => {
        setLoading(true);

        try {
            const options = {
                mode,
                ...(mode === 'platform' && { fromPlatform, toPlatform }),
                ...(mode === 'tone' && { toTone: selectedTone }),
                ...(mode === 'length' && { targetLength: lengthOption }),
                ...(mode === 'custom' && { customInstructions })
            };

            const result = await remixContent(content, options);

            if (result.success) {
                setRemixedContent(result.remixed);

                // Track content remixed event
                posthog.capture('content_remixed', {
                    remix_mode: mode,
                    from_platform: mode === 'platform' ? fromPlatform : null,
                    to_platform: mode === 'platform' ? toPlatform : null,
                    target_tone: mode === 'tone' ? selectedTone : null,
                    length_option: mode === 'length' ? lengthOption : null,
                    has_custom_instructions: mode === 'custom',
                    source_type: sourceType,
                    input_length: content?.length || 0,
                    output_length: result.remixed?.length || 0,
                });
                if (onUpdate) onUpdate(result.remixed);
            } else {
                toast.error('Failed to remix content: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Remix error:', error);
            posthog.captureException(error);
            toast.error('An error occurred while remixing');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToInbox = () => {
        saveIdea({
            content: remixedContent,
            platform: mode === 'platform' ? toPlatform : 'all',
            category: 'remixed',
            tags: ['remixed', mode]
        });

        // Track remix saved to inbox event
        posthog.capture('remix_saved_to_inbox', {
            remix_mode: mode,
            target_platform: mode === 'platform' ? toPlatform : 'all',
            content_length: remixedContent?.length || 0,
        });

        toast.success('Saved to Idea Inbox!');
        handleReset();
        onClose();
    };

    const handleReset = () => {
        setRemixedContent(null);
        setCustomInstructions('');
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
                maxWidth: '700px',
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
                    alignItems: 'center'
                }}>
                    <div>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                            🔄 Remix Content
                        </h3>
                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                            Transform your content for different platforms and audiences
                        </div>
                    </div>
                    <button
                        onClick={() => { handleReset(); onClose(); }}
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

                {!remixedContent ? (
                    <div style={{ padding: '24px' }}>
                        {/* Mode Selection */}
                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
                                Choose Transformation
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                                <button
                                    onClick={() => setMode('platform')}
                                    style={{
                                        padding: '12px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: mode === 'platform' ? 'white' : '#374151',
                                        background: mode === 'platform' ? '#2563eb' : 'white',
                                        border: `1px solid ${mode === 'platform' ? '#2563eb' : '#e5e7eb'}`,
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <i className="fa-solid fa-repeat" style={{ marginRight: '6px' }}></i>
                                    Change Platform
                                </button>
                                <button
                                    onClick={() => setMode('tone')}
                                    style={{
                                        padding: '12px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: mode === 'tone' ? 'white' : '#374151',
                                        background: mode === 'tone' ? '#2563eb' : 'white',
                                        border: `1px solid ${mode === 'tone' ? '#2563eb' : '#e5e7eb'}`,
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <i className="fa-solid fa-volume-high" style={{ marginRight: '6px' }}></i>
                                    Change Tone
                                </button>
                                <button
                                    onClick={() => setMode('length')}
                                    style={{
                                        padding: '12px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: mode === 'length' ? 'white' : '#374151',
                                        background: mode === 'length' ? '#2563eb' : 'white',
                                        border: `1px solid ${mode === 'length' ? '#2563eb' : '#e5e7eb'}`,
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <i className="fa-solid fa-text-height" style={{ marginRight: '6px' }}></i>
                                    Adjust Length
                                </button>
                                <button
                                    onClick={() => setMode('custom')}
                                    style={{
                                        padding: '12px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: mode === 'custom' ? 'white' : '#374151',
                                        background: mode === 'custom' ? '#2563eb' : 'white',
                                        border: `1px solid ${mode === 'custom' ? '#2563eb' : '#e5e7eb'}`,
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: '6px' }}></i>
                                    Custom
                                </button>
                            </div>
                        </div>

                        {/* Platform Mode */}
                        {mode === 'platform' && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    Convert from:
                                </div>
                                <select
                                    value={fromPlatform}
                                    onChange={(e) => setFromPlatform(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        marginBottom: '16px'
                                    }}
                                >
                                    {platforms.map(p => (
                                        <option key={p.id} value={p.id}>{p.label}</option>
                                    ))}
                                </select>

                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    To:
                                </div>
                                <select
                                    value={toPlatform}
                                    onChange={(e) => setToPlatform(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px'
                                    }}
                                >
                                    {platforms.map(p => (
                                        <option key={p.id} value={p.id}>{p.label}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Tone Mode */}
                        {mode === 'tone' && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    Select desired tone:
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {tones.map(tone => (
                                        <button
                                            key={tone.id}
                                            onClick={() => setSelectedTone(tone.id)}
                                            style={{
                                                padding: '10px 16px',
                                                fontSize: '13px',
                                                fontWeight: '500',
                                                color: selectedTone === tone.id ? 'white' : '#374151',
                                                background: selectedTone === tone.id ? '#2563eb' : 'white',
                                                border: `1px solid ${selectedTone === tone.id ? '#2563eb' : '#e5e7eb'}`,
                                                borderRadius: '6px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            <i className={`fa-solid ${tone.icon}`} style={{ marginRight: '6px' }}></i>
                                            {tone.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Length Mode */}
                        {mode === 'length' && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    How would you like to adjust the length?
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {['shorten', 'expand', 'thread'].map(opt => (
                                        <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '6px', background: lengthOption === opt ? '#eff6ff' : 'white' }}>
                                            <input
                                                type="radio"
                                                name="length"
                                                value={opt}
                                                checked={lengthOption === opt}
                                                onChange={(e) => setLengthOption(e.target.value)}
                                                style={{ width: '16px', height: '16px' }}
                                            />
                                            <span style={{ fontSize: '14px', fontWeight: '500', textTransform: 'capitalize' }}>
                                                {opt === 'thread' ? 'Convert to Thread' : opt}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Custom Mode */}
                        {mode === 'custom' && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                    Enter custom instructions:
                                </div>
                                <textarea
                                    value={customInstructions}
                                    onChange={(e) => setCustomInstructions(e.target.value)}
                                    placeholder="E.g., Make it more humorous and add statistics about the topic..."
                                    rows={4}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        resize: 'vertical',
                                        fontFamily: 'inherit'
                                    }}
                                />
                            </div>
                        )}

                        {/* Generate Button */}
                        <button
                            onClick={handleRemix}
                            disabled={loading || (mode === 'custom' && !customInstructions)}
                            style={{
                                width: '100%',
                                padding: '14px',
                                fontSize: '15px',
                                fontWeight: '600',
                                color: 'white',
                                background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {loading ? (
                                <>
                                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                                    Remixing...
                                </>
                            ) : (
                                <>
                                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                                    Generate Remix
                                </>
                            )}
                        </button>
                    </div>
                ) : (
                    <div style={{ padding: '24px' }}>
                        {/* Remixed Content Display */}
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#10b981', marginBottom: '12px' }}>
                                ✨ Remixed Content Ready!
                            </div>
                            <div style={{
                                padding: '16px',
                                background: '#f9fafb',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                fontSize: '14px',
                                color: '#374151',
                                lineHeight: '1.6',
                                whiteSpace: 'pre-wrap'
                            }}>
                                {remixedContent}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                onClick={handleReset}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#6b7280',
                                    background: 'white',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                <i className="fa-solid fa-rotate-left" style={{ marginRight: '6px' }}></i>
                                Remix Again
                            </button>
                            <button
                                onClick={handleSaveToInbox}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                <i className="fa-solid fa-inbox" style={{ marginRight: '6px' }}></i>
                                Save to Inbox
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
