'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';

export default function ScriptEditorPage({ params }) {
    const router = useRouter();
    const [script, setScript] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editableContent, setEditableContent] = useState('');

    useEffect(() => {
        const unwrapParams = async () => {
            const unwrappedParams = await params;
            fetchScript(unwrappedParams.id);
        };
        unwrapParams();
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
            }
        } catch (error) {
            console.error('Failed to save:', error);
            alert('Failed to save changes');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!script) return;

        if (!confirm('Are you sure you want to delete this script?')) {
            return;
        }

        try {
            await fetch(`/api/scripts/${script.id}`, {
                method: 'DELETE'
            });
            router.push('/scripts');
        } catch (error) {
            console.error('Failed to delete:', error);
            alert('Failed to delete script');
        }
    };

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                color: '#9ca3af'
            }}>
                Loading script...
            </div>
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
                                background: saving ? '#9ca3af' : '#2563eb',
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
                                    borderRadius: '6px'
                                }}>
                                    "{script.selected_hook}"
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Script Editor */}
                    <div style={{
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            padding: '16px 24px',
                            background: '#f9fafb',
                            borderBottom: '1px solid #e5e7eb'
                        }}>
                            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                                Script Content
                            </h3>
                        </div>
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
                                color: '#111827'
                            }}
                        />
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
                                whiteSpace: 'pre-wrap'
                            }}>
                                {typeof script.research_data === 'string'
                                    ? script.research_data
                                    : script.research_data.summary || JSON.stringify(script.research_data, null, 2)}
                            </div>
                        </details>
                    )}
                </div>
            </div>
        </Layout>
    );
}
