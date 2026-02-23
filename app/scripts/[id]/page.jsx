'use client';

import { useState, useEffect } from 'react';
import ResearchDisplay from '@/components/scripts/ResearchDisplay.jsx';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'dompurify';

export default function ScriptEditorPage({ params }) {
    const router = useRouter();
    const [script, setScript] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editableContent, setEditableContent] = useState('');
    const [viewMode, setViewMode] = useState('edit'); // 'edit' or 'preview'
    const [skeletonLines, setSkeletonLines] = useState(15);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        const unwrapParams = async () => {
            const unwrappedParams = await params;
            fetchScript(unwrappedParams.id);
        };
        unwrapParams();
        setIsMounted(true);
        
        // Calculate skeleton lines based on viewport height
        const calculateSkeletonLines = () => {
            const viewportHeight = window.innerHeight;
            const headerHeight = 150; // Approximate header height
            const lineHeight = 32; // Line height with margin
            const availableHeight = viewportHeight - headerHeight;
            const lines = Math.floor(availableHeight / lineHeight);
            setSkeletonLines(Math.max(8, Math.min(lines, 25))); // Min 8, max 25
        };
        
        calculateSkeletonLines();
        window.addEventListener('resize', calculateSkeletonLines);
        
        return () => window.removeEventListener('resize', calculateSkeletonLines);
    }, [params]);

    const fetchScript = async (id) => {
        try {
            const response = await fetch(`/api/scripts/${id}`);
            const data = await response.json();

            if (data.success) {
                setScript(data.script);
                setEditableContent(data.script.script_content || '');
            } else {
                console.error('Failed to fetch script');
                router.push('/scripts');
            }
        } catch (error) {
            console.error('Error fetching script:', error);
            router.push('/scripts');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!script) return;

        setSaving(true);
        try {
            const response = await fetch(`/api/scripts/${script.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ script_content: editableContent })
            });

            const data = await response.json();
            if (data.success) {
                setScript(data.script);
                router.push('/scripts');
            }
        } catch (error) {
            console.error('Failed to save:', error);
            toast.error('Failed to save changes');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = () => {
        if (!script) return;
        toast(`Delete "${script.title || script.topic || 'this script'}"?`, {
            description: 'Are you sure you want to delete this script? This action cannot be undone.',
            action: {
                label: 'Delete',
                onClick: () => executeDelete()
            }
        });
    };

    const executeDelete = async () => {
        try {
            await fetch(`/api/scripts/${script.id}`, {
                method: 'DELETE'
            });
            router.push('/scripts');
            toast.success('Script deleted successfully');
        } catch (error) {
            console.error('Failed to delete:', error);
            toast.error('Failed to delete script');
        }
    };

    if (loading) {
        return (
            <Layout currentView="scripts">
                <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
                    {/* Skeleton Header Bar */}
                    <div style={{
                        background: 'white',
                        borderBottom: '1px solid #e5e7eb',
                        padding: '16px 20px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '16px',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1', minWidth: '0' }}>
                            <div style={{
                                width: '24px',
                                height: '24px',
                                background: 'linear-gradient(90deg, #e5e7eb 25%, #d1d5db 50%, #e5e7eb 75%)',
                                backgroundSize: '200% 100%',
                                animation: 'shimmer 1.5s infinite',
                                borderRadius: '4px',
                                flexShrink: '0'
                            }} />
                            <div style={{ flex: '1', minWidth: '0' }}>
                                <div style={{
                                    height: '20px',
                                    maxWidth: '100%',
                                    width: '160px',
                                    background: 'linear-gradient(90deg, #e5e7eb 25%, #d1d5db 50%, #e5e7eb 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '4px',
                                    marginBottom: '6px'
                                }} />
                                <div style={{
                                    height: '12px',
                                    width: '100px',
                                    background: 'linear-gradient(90deg, #e5e7eb 25%, #d1d5db 50%, #e5e7eb 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '4px'
                                }} />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexShrink: '0' }}>
                            <div style={{
                                width: '70px',
                                height: '36px',
                                background: 'linear-gradient(90deg, #e5e7eb 25%, #d1d5db 50%, #e5e7eb 75%)',
                                backgroundSize: '200% 100%',
                                animation: 'shimmer 1.5s infinite',
                                borderRadius: '6px'
                            }} />
                            <div style={{
                                width: '60px',
                                height: '36px',
                                background: 'linear-gradient(90deg, #e5e7eb 25%, #d1d5db 50%, #e5e7eb 75%)',
                                backgroundSize: '200% 100%',
                                animation: 'shimmer 1.5s infinite',
                                borderRadius: '6px'
                            }} />
                        </div>
                    </div>

                    {/* Skeleton Main Content */}
                    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
                        {/* Skeleton Metadata Panel */}
                        <div style={{
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '24px',
                            marginBottom: '24px'
                        }}>
                            <div style={{
                                height: '16px',
                                width: '100px',
                                background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                backgroundSize: '200% 100%',
                                animation: 'shimmer 1.5s infinite',
                                borderRadius: '4px',
                                marginBottom: '16px'
                            }} />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i}>
                                        <div style={{
                                            height: '12px',
                                            width: '60px',
                                            background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                            backgroundSize: '200% 100%',
                                            animation: 'shimmer 1.5s infinite',
                                            borderRadius: '4px',
                                            marginBottom: '8px'
                                        }} />
                                        <div style={{
                                            height: '16px',
                                            width: '100%',
                                            background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                            backgroundSize: '200% 100%',
                                            animation: 'shimmer 1.5s infinite',
                                            borderRadius: '4px'
                                        }} />
                                    </div>
                                ))}
                            </div>
                            {/* Selected Hook Skeleton */}
                            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }}>
                                <div style={{
                                    height: '12px',
                                    width: '90px',
                                    background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '4px',
                                    marginBottom: '8px'
                                }} />
                                <div style={{
                                    height: '40px',
                                    background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '6px'
                                }} />
                            </div>
                        </div>

                        {/* Skeleton Script Content */}
                        <div style={{
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '32px'
                        }}>
                            {Array.from({ length: 12 }).map((_, i) => (
                                <div key={i} style={{ marginBottom: '12px' }}>
                                    <div style={{
                                        height: '16px',
                                        background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                        backgroundSize: '200% 100%',
                                        animation: 'shimmer 1.5s infinite',
                                        borderRadius: '4px',
                                        width: `${70 + (i * 11) % 25}%`
                                    }} />
                                </div>
                            ))}
                        </div>
                    </div>
                    
                    <style dangerouslySetInnerHTML={{
                        __html: `
                            @keyframes shimmer {
                                0% { background-position: 200% 0; }
                                100% { background-position: -200% 0; }
                            }
                        `
                    }} />
                </div>
            </Layout>
        );
    }

    if (!script) {
        return null;
    }

    return (
        <Layout currentView="scripts">
            <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
                {/* Header */}
                <div style={{
                    background: 'white',
                    borderBottom: '1px solid #e5e7eb',
                    padding: '16px 32px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    position: 'sticky',
                    top: 0,
                    zIndex: 10
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button
                            onClick={() => router.push('/scripts')}
                            style={{
                                padding: '8px',
                                background: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '18px',
                                color: '#6b7280'
                            }}
                        >
                            ←
                        </button>
                        <div>
                            <h1 style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
                                {script.title || script.topic || 'Untitled Script'}
                            </h1>
                            <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '2px' }}>
                                Last edited {new Date(script.updated_at).toLocaleDateString()}
                            </p>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button
                            onClick={handleDelete}
                            style={{
                                padding: '8px 16px',
                                fontSize: '14px',
                                fontWeight: '500',
                                color: '#dc2626',
                                background: 'transparent',
                                border: '1px solid #fecaca',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            Delete
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            style={{
                                padding: '8px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: saving ? '#9ca3af' : '#5b21b6',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: saving ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
                    {/* Metadata Panel */}
                    <div style={{
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '24px',
                        marginBottom: '24px'
                    }}>
                        <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#111827', marginBottom: '16px' }}>
                            Script Details
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', fontSize: '14px' }}>
                            <div>
                                <div style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>Topic</div>
                                <div style={{ color: '#111827', fontWeight: '500' }}>{script.topic || 'N/A'}</div>
                            </div>
                            <div>
                                <div style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>Type</div>
                                <div style={{ color: '#111827', fontWeight: '500' }}>{script.type || 'original'}</div>
                            </div>
                            <div>
                                <div style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>Status</div>
                                <div style={{ color: '#111827', fontWeight: '500' }}>{script.status || 'draft'}</div>
                            </div>
                            <div>
                                <div style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>Language</div>
                                <div style={{ color: '#111827', fontWeight: '500' }}>{script.metadata?.language || 'English'}</div>
                            </div>
                        </div>

                        {/* Show selected hook if available */}
                        {script.selected_hook && (
                            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }}>
                                <div style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>Selected Hook</div>
                                <div style={{
                                    color: '#111827',
                                    fontSize: '14px',
                                    fontStyle: 'italic',
                                    padding: '8px 12px',
                                    background: '#f9fafb',
                                    borderRadius: '6px',
                                    direction: script.metadata?.language === 'Arabic' ? 'rtl' : 'ltr',
                                    textAlign: script.metadata?.language === 'Arabic' ? 'right' : 'left'
                                }}>
                                    "{script.selected_hook}"
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Script Editor / Preview */}
                    <div style={{
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                    }}>
                        <div style={{
                            padding: '0 24px',
                            background: '#f9fafb',
                            borderBottom: '1px solid #e5e7eb',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            height: '48px'
                        }}>
                            <div style={{ display: 'flex', gap: '24px', height: '100%' }}>
                                <button
                                    onClick={() => setViewMode('edit')}
                                    style={{
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: viewMode === 'edit' ? '#7c3aed' : '#6b7280',
                                        background: 'transparent',
                                        border: 'none',
                                        borderBottom: viewMode === 'edit' ? '2px solid #7c3aed' : '2px solid transparent',
                                        cursor: 'pointer',
                                        padding: '0 4px',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    Editor
                                </button>
                                <button
                                    onClick={() => setViewMode('preview')}
                                    style={{
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: viewMode === 'preview' ? '#7c3aed' : '#6b7280',
                                        background: 'transparent',
                                        border: 'none',
                                        borderBottom: viewMode === 'preview' ? '2px solid #7c3aed' : '2px solid transparent',
                                        cursor: 'pointer',
                                        padding: '0 4px',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    Preview
                                </button>
                            </div>
                            <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: '500' }}>
                                {viewMode === 'edit' ? 'Markdown Supported' : 'Live Preview'}
                            </div>
                        </div>

                        {viewMode === 'edit' ? (
                            <textarea
                                value={editableContent}
                                onChange={(e) => setEditableContent(e.target.value)}
                                placeholder="Start writing your script..."
                                style={{
                                    width: '100%',
                                    minHeight: '600px',
                                    padding: '24px',
                                    fontSize: '15px',
                                    lineHeight: '1.8',
                                    border: 'none',
                                    outline: 'none',
                                    resize: 'vertical',
                                    fontFamily: 'inherit',
                                    color: '#111827',
                                    direction: script.metadata?.language === 'Arabic' ? 'rtl' : 'ltr',
                                    textAlign: script.metadata?.language === 'Arabic' ? 'right' : 'left'
                                }}
                            />
                        ) : (
                            <div style={{
                                padding: '32px',
                                minHeight: '600px',
                                color: '#374151',
                                fontSize: '16px',
                                lineHeight: '1.7',
                                direction: script.metadata?.language === 'Arabic' ? 'rtl' : 'ltr',
                                textAlign: script.metadata?.language === 'Arabic' ? 'right' : 'left'
                            }} className="markdown-preview">
                                <style jsx global>{`
                                    .markdown-preview h1, .research-html-output h1 { font-size: 2em; font-weight: 700; margin: 0.8em 0 0.4em; color: #111827; }
                                    .markdown-preview h2, .research-html-output h2 { font-size: 1.5em; font-weight: 600; margin: 1em 0 0.5em; color: #1f2937; border-bottom: 1px solid #f3f4f6; padding-bottom: 0.3em; }
                                    .markdown-preview h3, .research-html-output h3 { font-size: 1.25em; font-weight: 600; margin: 1em 0 0.5em; color: #374151; }
                                    .markdown-preview p, .research-html-output p { margin: 1em 0; }
                                    .markdown-preview ul, .research-html-output ul { margin: 1em 0; padding-left: 1.5em; }
                                    .markdown-preview li, .research-html-output li { margin: 0.5em 0; }
                                    .markdown-preview blockquote, .research-html-output blockquote { border-left: 4px solid #e5e7eb; padding-left: 1em; color: #6b7280; font-style: italic; margin: 1.5em 0; }
                                    .markdown-preview code, .research-html-output code { background: #f3f4f6; padding: 0.2em 0.4em; borderRadius: 4px; font-size: 0.9em; font-family: monospace; }
                                    .markdown-preview pre, .research-html-output pre { background: #f9fafb; padding: 1em; border-radius: 8px; overflow-x: auto; margin: 1.5em 0; border: 1px solid #e5e7eb; }
                                    .markdown-preview strong, .research-html-output strong { font-weight: 600; color: #111827; }
                                    .markdown-preview hr, .research-html-output hr { border: 0; border-top: 1px solid #e5e7eb; margin: 2em 0; }
                                    
                                    /* Highlight Boxes Styling */
                                    .markdown-preview blockquote {
                                        background: #f8fafc;
                                        border-left: 4px solid #3b82f6;
                                        padding: 16px 20px;
                                        margin: 24px 0;
                                        border-radius: 0 8px 8px 0;
                                        color: #1e293b;
                                        font-style: normal;
                                    }
                                    .markdown-preview blockquote strong {
                                        color: #2563eb;
                                        font-size: 0.85rem;
                                        text-transform: uppercase;
                                        letter-spacing: 0.05em;
                                        display: block;
                                        margin-bottom: 4px;
                                    }
                                    
                                    .research-html-output section { margin-bottom: 2rem; background: #fff; padding: 16px; border-radius: 8px; border: 1px solid #f3f4f6; }
                                    .research-html-output .summary { border-left: 4px solid #2563eb; }
                                    .research-html-output .facts { border-left: 4px solid #d97706; }
                                    .research-html-output .misconceptions { border-left: 4px solid #ef4444; }
                                `}</style>
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {editableContent || '*No content to preview*'}
                                </ReactMarkdown>
                            </div>
                        )}
                    </div>

                    {/* Research Panel (if available) */}
                    {script.research_data && (
                        <details style={{
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            marginTop: '24px',
                            overflow: 'hidden'
                        }}>
                            <summary style={{
                                padding: '16px 24px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#111827',
                                background: '#f9fafb',
                                listStyle: 'none'
                            }}>
                                📚 View Research
                            </summary>
                            <div style={{
                                padding: '24px',
                                fontSize: '14px',
                                lineHeight: '1.7',
                                color: '#374151',
                                direction: script.metadata?.language === 'Arabic' ? 'rtl' : 'ltr'
                            }}>
                                <ResearchDisplay 
                                    data={script.research_data} 
                                    language={script.metadata?.language || 'English'} 
                                />
                            </div>
                        </details>
                    )}
                </div>
            </div>
        </Layout>
    );
}
