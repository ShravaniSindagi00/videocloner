'use client';

import { useState } from 'react';

export default function OptimizationModal({ video, onClose }) {
    const [activeTab, setActiveTab] = useState('Title');
    const [currentTitle, setCurrentTitle] = useState(video?.snippet?.title || '');
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [suggestions, setSuggestions] = useState([
        { title: `${video?.snippet?.title?.slice(0, 30)}... | Complete Guide`, score: 84 },
        { title: `Why ${video?.snippet?.title?.slice(0, 20)}... Matters`, score: 82 },
        { title: `Ultimate Tutorial: ${video?.snippet?.title?.slice(0, 30)}...`, score: 79 }
    ]);

    if (!video) return null;

    // Mock scores locally for the modal interaction
    const scores = {
        title: 70,
        thumbnail: 28,
        tags: 80
    };

    // Handler: Regenerate title suggestions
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
                if (data.suggestions) {
                    setSuggestions(data.suggestions);
                }
            }
        } catch (e) {
            console.error('Failed to regenerate:', e);
            // Fallback: generate new mock suggestions
            setSuggestions([
                { title: `${currentTitle.slice(0, 25)}... - The Complete Guide 2025`, score: Math.floor(Math.random() * 10) + 80 },
                { title: `Top Secrets: ${currentTitle.slice(0, 20)}...`, score: Math.floor(Math.random() * 10) + 75 },
                { title: `How to Master ${currentTitle.slice(0, 20)}... Fast`, score: Math.floor(Math.random() * 10) + 70 }
            ]);
        } finally {
            setIsRegenerating(false);
        }
    };

    // Handler: Apply a suggested title
    const handleApplyTitle = (newTitle) => {
        setCurrentTitle(newTitle);
    };

    // Handler: Save changes
    const handleSave = async () => {
        setIsSaving(true);
        try {
            // In production, this would call YouTube API to update video
            await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
            alert('Changes saved successfully!');
            onClose();
        } catch (e) {
            console.error('Failed to save:', e);
            alert('Failed to save changes');
        } finally {
            setIsSaving(false);
        }
    };

    const renderTitleTab = () => (
        <div style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Current Title Input */}
            <div style={{
                background: '#f9fafb',
                padding: '24px',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                marginBottom: '32px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ color: '#6b7280', fontSize: '14px', fontWeight: '500' }}>Current Title</label>
                    <span style={{ color: '#6b7280', fontSize: '12px' }}>{currentTitle.length} of 100</span>
                </div>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <input
                        value={currentTitle}
                        onChange={(e) => setCurrentTitle(e.target.value)}
                        style={{
                            flex: 1,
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
                    <div style={{
                        background: '#b45309', // Darker yellow/orange
                        color: '#fcd34d',
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        border: '1px solid #d97706'
                    }}>{scores.title}</div>
                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Suggested Titles</h3>
                <button
                    onClick={handleRegenerate}
                    disabled={isRegenerating}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: isRegenerating ? '#9ca3af' : '#2563eb',
                        cursor: isRegenerating ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '14px',
                        fontWeight: '600'
                    }}
                >
                    <i className={`fa-solid ${isRegenerating ? 'fa-circle-notch fa-spin' : 'fa-rotate'}`}></i>
                    {isRegenerating ? 'Generating...' : 'Regenerate'}
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
                {suggestions.map((s, idx) => (
                    <div
                        key={idx}
                        onClick={() => handleApplyTitle(s.title)}
                        style={{
                            background: currentTitle === s.title ? '#eff6ff' : 'white',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            border: currentTitle === s.title ? '2px solid #2563eb' : '1px solid #e5e7eb',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <div style={{ position: 'relative' }}>
                            <img
                                src={video.snippet?.thumbnails?.medium?.url}
                                style={{ width: '100%', height: '160px', objectFit: 'cover', opacity: '0.8' }}
                            />
                            <div style={{
                                position: 'absolute',
                                bottom: '8px',
                                right: '8px',
                                background: 'rgba(0,0,0,0.8)',
                                color: 'white',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontSize: '12px'
                            }}>2:09</div>
                        </div>
                        <div style={{ padding: '16px' }}>
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                <div style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: '#f97316',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '700',
                                    flexShrink: 0
                                }}>M</div>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ color: '#111827', fontSize: '14px', margin: '0 0 8px 0', lineHeight: '1.4' }}>{s.title}</h4>
                                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                        Click to apply this title
                                    </div>
                                </div>
                                <div style={{
                                    background: s.score >= 80 ? '#065f46' : s.score >= 70 ? '#b45309' : '#991b1b',
                                    color: s.score >= 80 ? '#34d399' : s.score >= 70 ? '#fcd34d' : '#fecaca',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    fontWeight: '700',
                                    fontSize: '13px'
                                }}>{s.score}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderDetailsTab = () => (
        <div style={{ padding: '32px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>Description</h3>
                <textarea
                    defaultValue={video.snippet?.description}
                    style={{
                        width: '100%',
                        height: '120px',
                        padding: '16px',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb',
                        background: 'white',
                        fontSize: '14px',
                        color: '#334155',
                        resize: 'none',
                        lineHeight: '1.6'
                    }}
                />
            </div>

            <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>Tags & Suggestions</h3>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>{video.snippet?.tags?.length || 0}/500</span>
                </div>

                {/* Tags Container */}
                <div style={{
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '20px'
                }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {(video.snippet?.tags || []).map((tag, i) => (
                            <div key={i} style={{
                                background: '#f1f5f9',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '13px',
                                color: '#334155'
                            }}>
                                {tag}
                                <i className="fa-solid fa-xmark" style={{ cursor: 'pointer', color: '#94a3b8' }}></i>
                            </div>
                        ))}
                        {(!video.snippet?.tags || video.snippet?.tags.length === 0) && (
                            <div style={{ color: '#64748b', fontSize: '14px', fontStyle: 'italic' }}>No tags found. Add some from suggestions!</div>
                        )}
                    </div>

                    <div style={{ marginTop: '24px', borderTop: '1px solid #f1f5f9', paddingTop: '20px' }}>
                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#475569', marginBottom: '12px' }}>Recommended Tags</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {['Tutorial', 'Guide', 'Analysis', 'Data Science', 'Python', 'Education'].map((tag, i) => (
                                <div key={i} style={{
                                    background: 'white',
                                    border: '1px solid #cbd5e1',
                                    borderStyle: 'dashed',
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    fontSize: '13px',
                                    color: '#334155',
                                    cursor: 'pointer'
                                }}>
                                    <i className="fa-solid fa-plus" style={{ color: '#2563eb' }}></i> {tag}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderThumbnailTab = () => (
        <div style={{ padding: '32px', overflowY: 'auto', background: '#f8fafc' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', gap: '32px' }}>

                {/* Visual Side (Thumbnail Preview) */}
                <div style={{ flex: '1.2' }}>
                    <div style={{ borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', marginBottom: '16px' }}>
                        <img src={video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.medium?.url} style={{ width: '100%', display: 'block' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button style={{ background: '#2563eb', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '99px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>
                            <i className="fa-solid fa-pen"></i> Edit
                        </button>
                        <span style={{ color: '#ef4444', fontWeight: '700', fontSize: '14px' }}>{scores.thumbnail}</span>
                    </div>
                </div>

                {/* Analysis Side */}
                <div style={{ flex: '0.8' }}>

                    {/* Feedback List - Structured without Builder Upsell */}
                    <div>
                        <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '12px' }}>Review</h4>
                        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: '1.5', marginBottom: '20px' }}>
                            Your thumbnail effectively matches the topic... but enhancing emotional triggers...
                        </p>

                        <div style={{
                            background: 'white',
                            padding: '20px',
                            borderRadius: '16px',
                            border: '1px solid #e5e7eb'
                        }}>
                            <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '16px' }}>Feedback</h4>

                            {/* Great Section */}
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '12px' }}>Great</div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#16a34a', fontWeight: '500' }}>
                                        <i className="fa-solid fa-circle-check"></i> Topic Match
                                    </div>
                                    <i className="fa-solid fa-minus" style={{ color: '#94a3b8', fontSize: '12px' }}></i>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#16a34a', fontWeight: '500' }}>
                                        <i className="fa-solid fa-circle-check"></i> Resolution & aspect ratio
                                    </div>
                                    <i className="fa-solid fa-plus" style={{ color: '#94a3b8', fontSize: '12px' }}></i>
                                </div>
                            </div>

                            {/* Needs Improvement Section */}
                            <div>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '12px' }}>Needs Improvement</div>
                                {['Emotional Triggers', 'Visual Harmony', 'Eye Catching Elements', 'Uncluttered Composition', 'Color And Contrast', 'Unique Concept', 'Creative Execution', 'Curiosity Elicitation'].map(item => (
                                    <div key={item} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#ef4444', fontWeight: '500' }}>
                                            <i className="fa-regular fa-circle-xmark"></i> {item}
                                        </div>
                                        <i className="fa-solid fa-plus" style={{ color: '#94a3b8', fontSize: '12px' }}></i>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                width: '100%',
                maxWidth: '1000px',
                height: '90vh',
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
            }}>
                {/* Header */}
                <div style={{
                    padding: '16px 24px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'white'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#6b7280' }}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img src={video.snippet?.thumbnails?.default?.url} style={{ width: '40px', height: '24px', objectFit: 'cover', borderRadius: '4px' }} />
                            <div>
                                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#111827', margin: 0 }}>{video.snippet?.title}</h3>
                                <span style={{ fontSize: '12px', color: '#6b7280' }}>Published</span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        style={{
                            background: isSaving ? '#9ca3af' : '#2563eb',
                            color: 'white',
                            border: 'none',
                            padding: '8px 24px',
                            borderRadius: '99px',
                            fontWeight: '600',
                            cursor: isSaving ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        {isSaving ? (
                            <><i className="fa-solid fa-circle-notch fa-spin"></i> Saving...</>
                        ) : (
                            'Save'
                        )}
                    </button>
                </div>

                {/* Tabs - Dark background to match header from screenshot 1 */}
                <div style={{ padding: '0 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: '32px', background: 'white' }}>
                    {['Title', 'Thumbnail', 'Details'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            style={{
                                padding: '16px 0',
                                background: 'none',
                                border: 'none',
                                borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
                                color: activeTab === tab ? '#2563eb' : '#6b7280',
                                fontWeight: activeTab === tab ? '600' : '500',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            {tab}
                            {tab === 'Title' && <span style={{ fontSize: '11px', color: '#fcd34d', fontWeight: '700' }}>{scores.title}</span>}
                            {tab === 'Thumbnail' && <span style={{ fontSize: '11px', color: '#ef4444', fontWeight: '700' }}>{scores.thumbnail}</span>}
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div style={{ flex: 1, overflowY: 'auto', background: '#f8fafc' }}>
                    {activeTab === 'Title' && renderTitleTab()}
                    {activeTab === 'Thumbnail' && renderThumbnailTab()}
                    {activeTab === 'Details' && renderDetailsTab()}
                </div>

            </div>
        </div>
    );
}
