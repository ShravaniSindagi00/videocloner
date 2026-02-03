'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';


export default function MyStylePage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [styles, setStyles] = useState([]);
    const [currentStyle, setCurrentStyle] = useState({ name: '', prompt: '', samples: '' });
    const [isEditing, setIsEditing] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStyles = async (userId, username) => {
            try {
                if (username) {
                    const stylesRes = await fetch(`/api/mystyle?username=${encodeURIComponent(username)}`);
                    if (stylesRes.ok) {
                        const stylesData = await stylesRes.json();
                        setStyles(stylesData);
                        if (stylesData.length === 0) {
                            setIsEditing(true);
                        }
                    } else {
                        console.error('Failed to fetch styles');
                    }
                }
            } catch (error) {
                console.error('Error fetching styles:', error);
            } finally {
                setLoading(false);
            }
        };

        if (!authLoading && user) {
            fetchStyles(user.id, user.username);
        } else if (!authLoading && !user) {
            setLoading(false);
        }
    }, [user, authLoading]);

    const handleSave = async () => {
        if (!currentStyle.name || !currentStyle.prompt) return alert("Please fill in a name and style prompt.");
        if (!user || !user.username) return alert("User not identified. Please sign in.");

        try {
            const payload = {
                name: currentStyle.name,
                prompt: currentStyle.prompt,
                username: user.username,
                system_instruction: currentStyle.prompt // Mapping prompt to system_instruction as per API
            };

            // Note: The current API implementation only has POST (Create) and DELETE.
            // It doesn't seemingly support PUT (Update) based on provided file content.
            // So if ID exists, we might need to delete and recreate or if the API supported update.
            // However, the prompt says "Create GET POST and DELETE endpoints" - usually update is PUT.
            // The previous local storage logic handled update. 
            // For now, I will treat it as "Create New" or if ID exists, I might effectively duplicate unless I implement PUT.
            // But let's stick to what's available. If it's an edit, maybe we delete the old one first?
            // Actually, let's just use POST. If the user edits an existing style, the provided API doesn't mention an ID in POST body updating it.
            // I'll stick to POST for creating. If editing, I might need to tell the user that editing creates a new one 
            // OR I can try to DELETE then POST if it's an "edit" of an existing ID.
            // Let's look at the API again. POST only inserts. 
            // To support "Update", I should probably delete the old one if it's an edit.

            if (currentStyle.id) {
                // It's an edit - Delete old first (naive update)
                await fetch(`/api/mystyle?id=${currentStyle.id}`, { method: 'DELETE' });
            }

            const res = await fetch('/api/mystyle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const savedStyle = await res.json();

                // Refresh list
                const stylesRes = await fetch(`/api/mystyle?username=${encodeURIComponent(user.username)}`);
                const stylesData = await stylesRes.json();
                setStyles(stylesData);

                setIsEditing(false);
                setCurrentStyle({ name: '', prompt: '', samples: '' });
            } else {
                const err = await res.json();
                alert('Failed to save: ' + (err.error || 'Unknown error'));
            }

        } catch (e) {
            console.error('Error saving style:', e);
            alert('Error saving style.');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure?')) return;

        try {
            const res = await fetch(`/api/mystyle?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                setStyles(prev => prev.filter(s => s.id !== id));
            } else {
                alert('Failed to delete style');
            }
        } catch (e) {
            console.error('Error deleting style:', e);
            alert('Error deleting style');
        }
    };

    const handleEdit = (style) => {
        // We populate the form. Note that "samples" isn't persisted in the DB table based on the description, 
        // so it will be empty on edit, which is acceptable as it's just for generation.
        setCurrentStyle({
            ...style,
            samples: '', // content not saved in DB 
            prompt: style.system_instruction || style.prompt // handle mapping back if different
        });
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

    if (loading) {
        return (
            <Layout currentView="my-style">
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '24px', color: '#2563eb' }}></i>
                </div>
            </Layout>
        );
    }

    return (
        <Layout currentView="my-style">
            <div className="my-style-container" style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div className="my-style-header" style={{ marginBottom: '48px' }}>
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
                    <div className="my-style-edit-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                        overflow: 'hidden'
                    }}>
                        {/* Header */}
                        <div className="my-style-edit-header" style={{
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
                        <div className="my-style-edit-content" style={{ padding: '32px' }}>
                            {/* Style Name */}
                            <div className="my-style-name-field" style={{ marginBottom: '32px' }}>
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
                            <div className="my-style-two-column" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                                {/* Left: Analyzer */}
                                <div className="my-style-analyzer-section">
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
                                        className="my-style-analyzer-textarea"
                                        value={currentStyle.prompt}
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
                                        className="my-style-generate-btn"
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
                                <div className="my-style-prompt-section">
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
                                        className="my-style-prompt-textarea"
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
                        <div className="my-style-footer" style={{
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

                        <div className="my-style-styles-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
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
                                        {style.system_instruction || style.prompt}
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
