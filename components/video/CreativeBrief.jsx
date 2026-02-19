'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export default function CreativeBrief({ video, isOpen, onClose }) {
    if (!isOpen) return null;

    const [format, setFormat] = useState('Short-form');
    const [tone, setTone] = useState('Energetic');
    const [selectedStyleId, setSelectedStyleId] = useState('');
    const [savedStyles, setSavedStyles] = useState([]);

    // Load styles
    useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const styles = JSON.parse(localStorage.getItem('sa_styles') || '[]');
                setSavedStyles(styles);
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    const getStyleInstruction = () => {
        if (!selectedStyleId) return '';
        const style = savedStyles.find(s => s.id === selectedStyleId);
        return style ? `\n\nSTYLE GUIDE:\n${style.prompt}` : '';
    };

    const hookIdea = video.title.includes('?')
        ? `Start with the question: "${video.title}"`
        : `Start with a visual hook related to ${video.title}`;

    const handleCopy = () => {
        const briefText = `
CREATIVE BRIEF: ${video.title}
Format: ${format} | Tone: ${tone}${getStyleInstruction()}

HOOK (0-3s):
${hookIdea}
- Visual: Fast cuts, high contrast.

BODY (3-45s):
Key Message: ${video.description?.slice(0, 100)}...
- Focus on the main value prop.
- Keep pacing tight (change angle every 3s).

CTA (45-60s):
- Call to action: "Follow for more".

NOTES:
- Reference Video ID: ${video.id}
    `;
        navigator.clipboard.writeText(briefText);
        toast.success('Brief copied to clipboard!');
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.5)',
                zIndex: 50,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
            }}
        >
            <div
                style={{
                    background: '#fff',
                    borderRadius: 12,
                    width: '100%',
                    maxWidth: 672,
                    boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
                    overflow: 'hidden',
                }}
            >
                {/* Header */}
                <div
                    style={{
                        background: '#f9fafb',
                        borderBottom: '1px solid #e5e7eb',
                        padding: 16,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <h3
                        style={{
                            fontWeight: 700,
                            color: '#1f2937',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                        }}
                    >
                        <i className="fa-solid fa-file-pen" style={{ color: '#2563eb' }} />
                        Auto-Generated Brief
                    </h3>

                    <button
                        onClick={onClose}
                        style={{
                            color: '#9ca3af',
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                        }}
                    >
                        <i className="fa-solid fa-xmark" style={{ fontSize: 20 }} />
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: 24 }}>
                    <div
                        style={{
                            display: 'flex',
                            gap: 16,
                            marginBottom: 24,
                        }}
                    >
                        {/* Format */}
                        <div style={{ flex: 1 }}>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: '#6b7280',
                                    textTransform: 'uppercase',
                                    marginBottom: 4,
                                }}
                            >
                                Format
                            </label>
                            <select
                                value={format}
                                onChange={(e) => setFormat(e.target.value)}
                                style={{
                                    width: '100%',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: 8,
                                    padding: 8,
                                    fontSize: 14,
                                }}
                            >
                                <option>Short-form (Reels/TikTok)</option>
                                <option>Long-form (YouTube)</option>
                                <option>Ad Creative</option>
                            </select>
                        </div>

                        {/* Tone */}
                        <div style={{ flex: 1 }}>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: '#6b7280',
                                    textTransform: 'uppercase',
                                    marginBottom: 4,
                                }}
                            >
                                Tone
                            </label>
                            <select
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                style={{
                                    width: '100%',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: 8,
                                    padding: 8,
                                    fontSize: 14,
                                }}
                            >
                                <option>Energetic</option>
                                <option>Educational</option>
                                <option>Controversial</option>
                                <option>Calm/ASMR</option>
                            </select>
                        </div>

                        {/* Style Filter */}
                        {savedStyles.length > 0 && (
                            <div style={{ flex: 1 }}>
                                <label
                                    style={{
                                        display: 'block',
                                        fontSize: 10,
                                        fontWeight: 700,
                                        color: '#6b7280',
                                        textTransform: 'uppercase',
                                        marginBottom: 4,
                                    }}
                                >
                                    My Style
                                </label>
                                <select
                                    value={selectedStyleId}
                                    onChange={(e) => setSelectedStyleId(e.target.value)}
                                    style={{
                                        width: '100%',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: 8,
                                        padding: 8,
                                        fontSize: 14,
                                    }}
                                >
                                    <option value="">Default Tone</option>
                                    {savedStyles.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Brief Output */}
                    <div
                        style={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: 8,
                            padding: 24,
                            fontFamily: 'monospace',
                            fontSize: 14,
                            color: '#334155',
                            whiteSpace: 'pre-wrap',
                            lineHeight: 1.7,
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
                        }}
                    >
                        {`CREATIVE BRIEF: ${video.title}
Format: ${format} | Tone: ${tone}${getStyleInstruction()}

HOOK (0-3s):
${hookIdea}
- Visual: Fast cuts, high contrast.

BODY (3-45s):
Key Message: ${video.description ? video.description.slice(0, 100) + '...' : 'Cover main points.'
                            }
- Focus on the main value prop.
- Keep pacing tight (change angle every 3s).

CTA (45-60s):
- Call to action: "Follow for more".

NOTES:
- Reference Video ID: ${video.id}`}
                    </div>
                </div>

                {/* Footer */}
                <div
                    style={{
                        background: '#f9fafb',
                        borderTop: '1px solid #e5e7eb',
                        padding: 16,
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 12,
                    }}
                >
                    <button
                        onClick={onClose}
                        style={{
                            padding: '8px 16px',
                            fontSize: 14,
                            fontWeight: 500,
                            color: '#4b5563',
                            background: 'transparent',
                            border: 'none',
                            borderRadius: 8,
                            cursor: 'pointer',
                        }}
                    >
                        Cancel
                    </button>

                    <button
                        onClick={handleCopy}
                        style={{
                            padding: '8px 16px',
                            fontSize: 14,
                            fontWeight: 700,
                            color: '#fff',
                            background: '#2563eb',
                            borderRadius: 8,
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                            cursor: 'pointer',
                        }}
                    >
                        <i className="fa-regular fa-copy" />
                        Copy to Clipboard
                    </button>
                </div>
            </div>
        </div>
    );
}