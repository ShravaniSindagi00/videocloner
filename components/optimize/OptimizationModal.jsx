'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { ViralAnalysis } from '@/lib/viralAnalysis';

export default function OptimizationModal({ video, onClose }) {
    const [activeTab, setActiveTab] = useState('Title');
    const [currentTitle, setCurrentTitle] = useState(video?.snippet?.title || '');

    // Real Analysis State
    const [titleAnalysis, setTitleAnalysis] = useState(null);
    const [thumbnailAnalysis, setThumbnailAnalysis] = useState(null);
    const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

    const [suggestions, setSuggestions] = useState([]);
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        // 1. Analyze Title immediately (Client-side)
        const analysis = ViralAnalysis.analyzeHook(currentTitle);
        setTitleAnalysis(analysis);

        // 2. Analyze Thumbnail - MANUAL ONLY NOW
        // const thumbUrl = video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.medium?.url;
        // if (thumbUrl && !thumbnailAnalysis) {
        //     analyzeThumbnail(thumbUrl);
        // }

        // 3. Initial Suggestions (if any)
        if (suggestions.length === 0) {
            handleRegenerate(); // Fetch initial alternatives
        }
    }, [currentTitle, video]);

    const analyzeThumbnail = async (url) => {
        setIsAnalyzingImage(true);
        try {
            const res = await fetch('/api/gemini/vision', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageUrl: url,
                    prompt: "Analyze this YouTube thumbnail. Rate it from 0-100 based on: Text Readability, Face Expression, and High Contrast. Return JSON: { \"score\": 85, \"feedback\": [\"Good contrast\", \"Text too small\"] }"
                })
            });
            const data = await res.json();
            if (data.success) {
                const jsonMatch = data.data.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    setThumbnailAnalysis(JSON.parse(jsonMatch[0]));
                }
            }
        } catch (e) {
            console.error("Thumbnail analysis failed", e);
        } finally {
            setIsAnalyzingImage(false);
        }
    };

    const handleRegenerate = async () => {
        setIsRegenerating(true);
        try {
            const res = await fetch('/api/ai/titles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: currentTitle, topic: video?.snippet?.title })
            });
            if (res.ok) {
                const data = await res.json();
                if (data.suggestions) setSuggestions(data.suggestions);
            }
        } catch (e) {
            console.error('Failed to regenerate:', e);
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleApplyTitle = (newTitle) => {
        setCurrentTitle(newTitle);
        // Re-analyze immediately
        setTitleAnalysis(ViralAnalysis.analyzeHook(newTitle));
    };

    const handleSave = async () => {
        setIsSaving(true);
        // Simulate save
        await new Promise(r => setTimeout(r, 1000));
        toast.success('Changes saved successfully!');
        setIsSaving(false);
        onClose();
    };

    // Calculate score colors
    const getScoreColor = (score) => {
        if (!score) return '#9ca3af';
        if (score >= 80) return '#16a34a'; // Green
        if (score >= 60) return '#d97706'; // Orange
        return '#dc2626'; // Red
    };

    const renderTitleTab = () => (
        <div style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Analysis Box */}
            <div style={{
                background: '#f9fafb',
                padding: '24px',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                marginBottom: '32px'
            }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ color: '#6b7280', fontSize: '14px', fontWeight: '500', display: 'block', marginBottom: '8px' }}>Current Title</label>
                        <input
                            value={currentTitle}
                            onChange={(e) => setCurrentTitle(e.target.value)}
                            style={{
                                width: '100%',
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderBottom: '2px solid #2563eb',
                                color: '#111827',
                                fontSize: '18px',
                                padding: '12px',
                                borderRadius: '8px',
                                outline: 'none',
                                fontWeight: '500'
                            }}
                        />
                    </div>
                    {/* Real Score Badge */}
                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            background: getScoreColor(titleAnalysis?.score),
                            color: 'white',
                            width: '56px',
                            height: '56px',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '20px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}>{titleAnalysis?.score || '-'}</div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px', fontWeight: '500' }}>Hook Score</div>
                    </div>
                </div>

                {/* Real Breakdown Factors */}
                {titleAnalysis && (
                    <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
                        {titleAnalysis.breakdown.map((item, i) => (
                            <div key={i} style={{
                                background: '#ecfdf5',
                                color: '#047857',
                                padding: '6px 12px',
                                borderRadius: '99px',
                                fontSize: '13px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}>
                                <i className="fa-solid fa-check"></i> {item.factor}
                            </div>
                        ))}
                        {titleAnalysis.suggestions.map((s, i) => (
                            <div key={`s-${i}`} style={{
                                background: '#fff1f2',
                                color: '#be123c',
                                padding: '6px 12px',
                                borderRadius: '99px',
                                fontSize: '13px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}>
                                <i className="fa-solid fa-circle-exclamation"></i> {s}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Suggestions Grid */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>AI Alternatives</h3>
                <button
                    onClick={handleRegenerate}
                    disabled={isRegenerating}
                    style={{
                        background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600'
                    }}
                >
                    <i className={`fa-solid ${isRegenerating ? 'fa-spinner fa-spin' : 'fa-rotate-right'}`}></i> Regenerate
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                {suggestions.map((s, idx) => (
                    <div key={idx} onClick={() => handleApplyTitle(s.title)}
                        style={{
                            padding: '16px', border: '1px solid #e5e7eb', borderRadius: '12px',
                            background: currentTitle === s.title ? '#eff6ff' : 'white', cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}>
                        <div style={{ fontWeight: '600', color: '#111827', marginBottom: '8px' }}>{s.title}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>Click to apply</span>
                            <span style={{
                                background: '#f3f4f6', padding: '2px 8px', borderRadius: '4px',
                                fontSize: '11px', fontWeight: '700', color: '#374151'
                            }}>Score: {s?.score || 'N/A'}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderThumbnailTab = () => (
        <div style={{ padding: '32px', overflowY: 'auto' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', gap: '32px' }}>
                {/* Visual Side */}
                <div style={{ flex: '1.2' }}>
                    <div style={{ borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', marginBottom: '16px' }}>
                        <img src={video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.medium?.url} style={{ width: '100%', display: 'block' }} />
                    </div>
                    {isAnalyzingImage ? (
                        <div style={{ fontSize: '13px', color: '#2563eb', textAlign: 'center' }}><i className="fa-solid fa-robot fa-spin"></i> Analyzing thumbnail...</div>
                    ) : thumbnailAnalysis ? (
                        <div style={{ textAlign: 'center', fontWeight: '700', fontSize: '18px', color: getScoreColor(thumbnailAnalysis?.score) }}>
                            AI Score: {thumbnailAnalysis?.score || 'N/A'}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', paddingTop: '10px' }}>
                            <button
                                onClick={() => analyzeThumbnail(video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.medium?.url)}
                                style={{
                                    background: '#2563eb', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '8px',
                                    fontWeight: '600', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 auto'
                                }}
                            >
                                <i className="fa-solid fa-wand-magic-sparkles"></i> Analyze Thumbnail
                            </button>
                            <p style={{ fontSize: '11px', color: '#6b7280', marginTop: '8px' }}>Uses 1 AI Token</p>
                        </div>
                    )}
                </div>

                {/* Analysis Side */}
                <div style={{ flex: '0.8' }}>
                    <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>AI Feedback</h4>
                    {thumbnailAnalysis?.feedback ? (
                        <ul style={{ paddingLeft: '20px', color: '#4b5563', lineHeight: '1.6' }}>
                            {thumbnailAnalysis.feedback.map((f, i) => (
                                <li key={i}>{f}</li>
                            ))}
                        </ul>
                    ) : (
                        <div style={{ color: '#9ca3af', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>
                            <i className="fa-regular fa-image" style={{ fontSize: '24px', marginBottom: '8px', display: 'block' }}></i>
                            Click "Analyze Thumbnail" to get AI feedback on faces, text, and composition.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderDetailsTab = () => (
        <div style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
            Description and Tags optimization coming in Phase 2.
        </div>
    );

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div style={{ background: 'white', width: '100%', maxWidth: '1000px', height: '90vh', borderRadius: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

                {/* Header */}
                <div style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#6b7280' }}><i className="fa-solid fa-xmark"></i></button>
                        <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>Optimize: {video.snippet?.title}</h3>
                    </div>
                    <button onClick={handleSave} disabled={isSaving} style={{ background: '#2563eb', color: 'white', border: 'none', padding: '8px 24px', borderRadius: '99px', fontWeight: '600', cursor: 'pointer' }}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>

                {/* Tabs */}
                <div style={{ padding: '0 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: '32px', background: 'white' }}>
                    {['Title', 'Thumbnail', 'Details'].map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '16px 0', background: 'none', border: 'none', borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent', color: activeTab === tab ? '#2563eb' : '#6b7280', fontWeight: '600', cursor: 'pointer' }}>
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div style={{ flex: 1, overflowY: 'auto', background: '#f8fafc' }}>
                    {activeTab === 'Title' && renderTitleTab()}
                    {activeTab === 'Thumbnail' && renderThumbnailTab()}
                    {activeTab === 'Details' && renderDetailsTab()}
                </div>
            </div>
        </div>
    );
}
