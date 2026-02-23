'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Storage } from '@/lib/storage';
import { db } from '@/lib/db';
import useAuth from '@/hooks/useAuth';

export default function ScriptGenerator({ onGenerated, loading, setLoading }) {
    const { user } = useAuth();
    const [topic, setTopic] = useState('');
    const [showModifiers, setShowModifiers] = useState(false);

    // Modifiers
    const [selectedType, setSelectedType] = useState('Script');
    const [selectedLength, setSelectedLength] = useState('Medium');
    const [selectedTone, setSelectedTone] = useState('Conversational');

    // My Styles
    const [userStyles, setUserStyles] = useState([]);
    const [selectedStyle, setSelectedStyle] = useState('');

    useEffect(() => {
        const fetchStyles = async () => {
            if (!user?.username) return;
            try {
                const res = await fetch(`/api/mystyle?username=${encodeURIComponent(user.username)}`);
                const data = await res.json();
                if (Array.isArray(data)) setUserStyles(data);
            } catch (e) {
                console.error("Failed to load styles", e);
            }
        };
        fetchStyles();
    }, [user]);

    const contentTypes = ['Script', 'Hook', 'Outline'];
    const lengths = ['Short', 'Medium', 'Long'];
    const tones = ['Conversational', 'Professional', 'Educational', 'Hype'];

    const handleGenerate = async (e) => {
        if (e) e.preventDefault();
        if (!topic.trim()) return;

        setLoading(true);

        try {
            // SILENT CONTEXT INJECTION
            const trends = Storage.get('sa_trending_topics', []).map(t => t.name || t.topic || t).slice(0, 5);
            const videos = Storage.get('sa_videos', []);
            const outliers = videos.filter(v => v.outlier || (v.metrics && parseFloat(v.metrics.multiplier) > 2.0)).slice(0, 5);

            // Get last few keyword searches from IndexedDB
            let keywords = [];
            try {
                const recentKeywords = await db.keywords.orderBy('cachedAt').reverse().limit(10).toArray();
                keywords = recentKeywords.map(k => k.key);
            } catch (err) {
                console.warn('Could not fetch keywords for context:', err);
            }

            const response = await fetch('/api/ai/script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic,
                    type: selectedType,
                    length: selectedLength,
                    tone: selectedTone,
                    userStyle: selectedStyle,
                    context: {
                        trends,
                        outliers: outliers.map(o => ({ title: o.title })),
                        keywords
                    }
                })
            });

            const result = await response.json();
            console.log(result);
            if (result) {
                // Pass script content and metadata to parent
                onGenerated({
                    script: result.script,
                    metadata: {
                        topic,
                        type: selectedType,
                        length: selectedLength,
                        tone: selectedTone,
                        userStyle: selectedStyle,
                        context: {
                            trends,
                            outliers: outliers.map(o => ({ title: o.title })),
                            keywords
                        }
                    }
                });
            } else {
                toast.error(result.error || 'Failed to generate script');
            }
        } catch (error) {
            console.error('Generation Error:', error);
            toast.error('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '800px', margin: '140px auto 0' }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#111827', marginBottom: '12px' }}>
                    What's your video about?
                </h2>
                <p style={{ color: '#6b7280', fontSize: '18px' }}>
                    AI will draft a high-retention script backed by your channel data.
                </p>
            </div>

            <form onSubmit={handleGenerate} style={{ background: 'white', padding: '12px', borderRadius: '24px', border: '1px solid #e5e7eb', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)', display: 'flex', gap: '12px', position: 'relative' }}>
                <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="E.g. The hidden truth about 1990s supercars..."
                    style={{ flex: 1, border: 'none', padding: '16px 24px', fontSize: '18px', outline: 'none', borderRadius: '16px' }}
                />
                <button
                    type="submit"
                    disabled={loading}
                    style={{ background: '#5b21b6', color: 'white', border: 'none', padding: '12px 32px', borderRadius: '16px', fontWeight: '700', fontSize: '16px', cursor: loading ? 'wait' : 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.2)' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                >
                    {loading ? 'AI Drafting...' : 'Generate'}
                </button>
            </form>

            {/* Modifiers Toggle */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
                <button
                    onClick={() => setShowModifiers(!showModifiers)}
                    style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    <i className={`fa-solid ${showModifiers ? 'fa-chevron-up' : 'fa-sliders'}`}></i>
                    {showModifiers ? 'Hide Options' : 'Customize Style (Optional)'}
                </button>
            </div>

            {showModifiers && (
                <div style={{ background: '#f9fafb', border: '1px solid #f1f5f9', borderRadius: '20px', padding: '24px', marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '12px' }}>Content Type</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {contentTypes.map(t => (
                                <button key={t} onClick={() => setSelectedType(t)} style={{ padding: '6px 12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', border: '1px solid', borderColor: selectedType === t ? '#7c3aed' : '#e5e7eb', background: selectedType === t ? 'rgba(109, 40, 217, 0.08)' : 'white', color: selectedType === t ? '#7c3aed' : '#6b7280', cursor: 'pointer' }}>{t}</button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '12px' }}>Length</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {lengths.map(l => (
                                <button key={l} onClick={() => setSelectedLength(l)} style={{ padding: '6px 12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', border: '1px solid', borderColor: selectedLength === l ? '#7c3aed' : '#e5e7eb', background: selectedLength === l ? 'rgba(109, 40, 217, 0.08)' : 'white', color: selectedLength === l ? '#7c3aed' : '#6b7280', cursor: 'pointer' }}>{l}</button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '12px' }}>Tone</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {tones.map(t => (
                                <button key={t} onClick={() => setSelectedTone(t)} style={{ padding: '6px 12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', border: '1px solid', borderColor: selectedTone === t ? '#7c3aed' : '#e5e7eb', background: selectedTone === t ? 'rgba(109, 40, 217, 0.08)' : 'white', color: selectedTone === t ? '#7c3aed' : '#6b7280', cursor: 'pointer' }}>{t}</button>
                            ))}
                        </div>
                    </div>
                    {/* My Styles */}
                    {userStyles.length > 0 && (
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', marginBottom: '12px' }}>My Style</label>
                            <select
                                value={selectedStyle}
                                onChange={(e) => setSelectedStyle(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    borderRadius: '10px',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    border: '1px solid #d8b4fe',
                                    background: '#faf5ff',
                                    color: '#6b21a8',
                                    outline: 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value="">Default Style</option>
                                {userStyles.map(s => (
                                    <option key={s.id} value={s.prompt}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            )}

            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
