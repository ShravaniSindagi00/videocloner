'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';

export default function MyStylePage() {
    const [styles, setStyles] = useState([]);
    const [currentStyle, setCurrentStyle] = useState({ name: '', prompt: '', samples: '' });
    const [isEditing, setIsEditing] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);

    useEffect(() => {
        const saved = Storage.get('sa_styles', []);
        setStyles(saved);
        if (saved.length === 0) {
            setIsEditing(true);
        }
    }, []);

    const handleSave = () => {
        if (!currentStyle.name || !currentStyle.prompt) return alert("Please fill in a name and style prompt.");

        let updatedStyles;
        if (currentStyle.id) {
            updatedStyles = styles.map(s => s.id === currentStyle.id ? currentStyle : s);
        } else {
            updatedStyles = [...styles, { ...currentStyle, id: Date.now().toString() }];
        }

        setStyles(updatedStyles);
        Storage.set('sa_styles', updatedStyles);
        setIsEditing(false);
        setCurrentStyle({ name: '', prompt: '', samples: '' });
    };

    const handleDelete = (id) => {
        if (!confirm('Are you sure?')) return;
        const updated = styles.filter(s => s.id !== id);
        setStyles(updated);
        Storage.set('sa_styles', updated);
    };

    const handleEdit = (style) => {
        setCurrentStyle(style);
        setIsEditing(true);
    };

    const handleAnalyze = async () => {
        if (!currentStyle.samples || currentStyle.samples.length < 50) return alert("Please provide more sample text for analysis.");

        setAnalyzing(true);
        try {
            const res = await fetch('/api/gemini/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: `Analyze the following sample text and define the writing style, tone, and formatting rules as a concise instruction prompt for an AI. 
                    
                    Sample Text:
                    "${currentStyle.samples}"
                    
                    Output only the prompt instruction.`
                })
            });
            const data = await res.json();
            if (data.success) {
                setCurrentStyle(prev => ({ ...prev, prompt: data.data }));
            } else {
                alert("Analysis failed. Try again.");
            }
        } catch (e) {
            console.error(e);
            alert("Error analyzing style.");
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <Layout currentView="my-style">
            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{ marginBottom: '48px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
                        <div style={{
                            width: '48px',
                            height: '48px',
                            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '20px'
                        }}>
                            <i className="fa-solid fa-pen-nib"></i>
                        </div>
                        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#111827', margin: 0 }}>My Style</h1>
                    </div>
                    <p style={{ fontSize: '16px', color: '#6b7280', margin: 0 }}>Define your unique brand voice for content generation.</p>
                </div>

                {isEditing ? (
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                        overflow: 'hidden'
                    }}>
                        {/* Header */}
                        <div style={{
                            padding: '24px 32px',
                            borderBottom: '1px solid #e5e7eb',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#111827', margin: 0 }}>
                                {currentStyle.id ? 'Edit Style' : 'New Style'}
                            </h2>
                            <button
                                onClick={() => setIsEditing(false)}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: 'transparent',
                                    color: '#9ca3af',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '18px'
                                }}
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        {/* Content */}
                        <div style={{ padding: '32px' }}>
                            {/* Style Name */}
                            <div style={{ marginBottom: '32px' }}>
                                <label style={{
                                    display: 'block',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    color: '#374151',
                                    marginBottom: '8px'
                                }}>
                                    Style Name
                                </label>
                                <input
                                    type="text"
                                    value={currentStyle.name}
                                    onChange={e => setCurrentStyle(prev => ({ ...prev, name: e.target.value }))}
                                    placeholder="e.g. LinkedIn Professional, TikTok Energetic..."
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        fontSize: '15px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        transition: 'all 0.2s',
                                        fontWeight: '500'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                />
                            </div>

                            {/* Two Column Layout */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                                {/* Left: Analyzer */}
                                <div>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '12px'
                                    }}>
                                        <label style={{
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: '#374151'
                                        }}>
                                            AI Style Analyzer
                                        </label>
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '600',
                                            color: '#6b7280',
                                            background: '#f3f4f6',
                                            padding: '4px 8px',
                                            borderRadius: '4px'
                                        }}>
                                            OPTIONAL
                                        </span>
                                    </div>
                                    <p style={{
                                        fontSize: '13px',
                                        color: '#6b7280',
                                        marginBottom: '12px',
                                        lineHeight: '1.5'
                                    }}>
                                        Paste examples of your writing. We'll analyze your tone and generate a style prompt.
                                    </p>
                                    <textarea
                                        value={currentStyle.samples}
                                        onChange={e => setCurrentStyle(prev => ({ ...prev, samples: e.target.value }))}
                                        placeholder="Paste 2-3 sample scripts or posts here..."
                                        style={{
                                            width: '100%',
                                            height: '280px',
                                            padding: '16px',
                                            fontSize: '14px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            outline: 'none',
                                            resize: 'none',
                                            fontFamily: 'inherit',
                                            lineHeight: '1.6',
                                            marginBottom: '12px'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                                        onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                    />
                                    <button
                                        onClick={handleAnalyze}
                                        disabled={analyzing}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: analyzing ? '#9ca3af' : '#2563eb',
                                            background: 'white',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            cursor: analyzing ? 'not-allowed' : 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        {analyzing ? (
                                            <><i className="fa-solid fa-circle-notch fa-spin"></i> Analyzing...</>
                                        ) : (
                                            <><i className="fa-solid fa-wand-magic-sparkles"></i> Auto-Generate Prompt</>
                                        )}
                                    </button>
                                </div>

                                {/* Right: Prompt */}
                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: '#374151',
                                        marginBottom: '12px'
                                    }}>
                                        System Instruction
                                    </label>
                                    <textarea
                                        value={currentStyle.prompt}
                                        onChange={e => setCurrentStyle(prev => ({ ...prev, prompt: e.target.value }))}
                                        placeholder="Write in a concise, punchy tone. Use emojis sparingly. Focus on actionable advice."
                                        style={{
                                            width: '100%',
                                            height: '360px',
                                            padding: '16px',
                                            fontSize: '13px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            outline: 'none',
                                            resize: 'none',
                                            fontFamily: 'ui-monospace, monospace',
                                            lineHeight: '1.6',
                                            background: '#f9fafb'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                                        onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{
                            padding: '20px 32px',
                            borderTop: '1px solid #e5e7eb',
                            display: 'flex',
                            justifyContent: 'flex-end',
                            gap: '12px'
                        }}>
                            <button
                                onClick={() => setIsEditing(false)}
                                style={{
                                    padding: '10px 20px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#374151',
                                    background: 'white',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                style={{
                                    padding: '10px 24px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                Save Style
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => { setIsEditing(true); setCurrentStyle({ name: '', prompt: '', samples: '' }); }}
                                style={{
                                    padding: '12px 24px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                            >
                                <i className="fa-solid fa-plus"></i> Create New Style
                            </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                            {styles.map(style => (
                                <div
                                    key={style.id}
                                    onClick={() => handleEdit(style)}
                                    style={{
                                        background: 'white',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '12px',
                                        padding: '24px',
                                        cursor: 'pointer',
                                        position: 'relative',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                                        e.currentTarget.style.borderColor = '#2563eb';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.boxShadow = 'none';
                                        e.currentTarget.style.borderColor = '#e5e7eb';
                                    }}
                                >
                                    <div style={{
                                        position: 'absolute',
                                        top: '16px',
                                        right: '16px',
                                        opacity: 0,
                                        transition: 'opacity 0.2s'
                                    }}
                                        className="delete-btn">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleDelete(style.id); }}
                                            style={{
                                                width: '32px',
                                                height: '32px',
                                                borderRadius: '6px',
                                                border: 'none',
                                                background: '#fee2e2',
                                                color: '#dc2626',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                        >
                                            <i className="fa-solid fa-trash-can"></i>
                                        </button>
                                    </div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                                        {style.name}
                                    </h3>
                                    <p style={{
                                        fontSize: '13px',
                                        color: '#6b7280',
                                        lineHeight: '1.5',
                                        fontFamily: 'ui-monospace, monospace',
                                        overflow: 'hidden',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 3,
                                        WebkitBoxOrient: 'vertical'
                                    }}>
                                        {style.prompt}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            <style jsx>{`
                div:hover .delete-btn {
                    opacity: 1 !important;
                }
            `}</style>
        </Layout>
    );
}
