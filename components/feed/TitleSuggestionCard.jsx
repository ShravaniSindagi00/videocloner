'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export default function TitleSuggestionCard({ video, onApply, onDismiss }) {
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [isApplying, setIsApplying] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [suggestedTitle, setSuggestedTitle] = useState(
        video?.snippet?.title ? generateBetterTitle(video.snippet.title) : "Optimized Title Suggestion"
    );
    const [editedTitle, setEditedTitle] = useState(suggestedTitle);
    const [suggestionScore, setSuggestionScore] = useState(83);

    if (!video) return null;

    const currentTitle = video.snippet?.title;

    // Simple title improvement function (in production, call AI API)
    function generateBetterTitle(title) {
        const prefixes = [
            "How to Master",
            "The Complete Guide to",
            "Why You Need to Know About",
            "Everything You Need to Know:"
        ];
        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const shortTitle = title.length > 40 ? title.substring(0, 40) + '...' : title;
        return `${prefix} ${shortTitle}`;
    }

    const handleRegenerate = async () => {
        setIsRegenerating(true);
        try {
            // Try to call AI API
            const res = await fetch('/api/ai/titles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: currentTitle })
            });

            if (res.ok) {
                const data = await res.json();
                if (data.suggestions && data.suggestions.length > 0) {
                    const newTitle = data.suggestions[0].title;
                    setSuggestedTitle(newTitle);
                    setEditedTitle(newTitle);
                    setSuggestionScore(data.suggestions[0].score || Math.floor(Math.random() * 15) + 75);
                }
            } else {
                // Fallback to local generation
                const newTitle = generateBetterTitle(currentTitle);
                setSuggestedTitle(newTitle);
                setEditedTitle(newTitle);
                setSuggestionScore(Math.floor(Math.random() * 15) + 75);
            }
        } catch (error) {
            console.error('Failed to regenerate:', error);
            // Fallback
            const newTitle = generateBetterTitle(currentTitle);
            setSuggestedTitle(newTitle);
            setEditedTitle(newTitle);
            setSuggestionScore(Math.floor(Math.random() * 15) + 75);
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleStartEdit = () => {
        setEditedTitle(suggestedTitle);
        setIsEditing(true);
    };

    const handleSaveEdit = () => {
        setSuggestedTitle(editedTitle);
        setIsEditing(false);
        // Recalculate score based on length (simple heuristic)
        const newScore = Math.min(95, Math.max(50, 80 + (60 - editedTitle.length) / 5));
        setSuggestionScore(Math.round(newScore));
    };

    const handleCancelEdit = () => {
        setEditedTitle(suggestedTitle);
        setIsEditing(false);
    };

    const handleApplyTitle = async () => {
        setIsApplying(true);
        try {
            // In production, this would call YouTube API to update the title
            await new Promise(resolve => setTimeout(resolve, 1000));

            if (onApply) {
                onApply(video.id, suggestedTitle);
            }

            toast.success(`Title updated to: "${suggestedTitle}"`);
        } catch (error) {
            console.error('Failed to apply title:', error);
            toast.error('Failed to apply title. Please try again.');
        } finally {
            setIsApplying(false);
        }
    };

    const handleDismiss = () => {
        if (onDismiss) {
            onDismiss(video.id);
        }
    };

    return (
        <div style={{
            background: 'white',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            padding: '24px',
            marginBottom: '24px',
            color: '#1e293b'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Title Suggestion</h3>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>• 1h ago</span>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <i className="fa-regular fa-message" style={{ color: '#94a3b8', cursor: 'pointer' }}></i>
                    <i
                        className="fa-solid fa-xmark"
                        style={{ color: '#94a3b8', cursor: 'pointer' }}
                        onClick={handleDismiss}
                    ></i>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                {/* Left: Video */}
                <div style={{ width: '280px', flexShrink: 0 }}>
                    <img
                        src={video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url}
                        alt={currentTitle}
                        style={{ width: '100%', borderRadius: '12px', objectFit: 'cover', aspectRatio: '16/9' }}
                    />
                </div>

                {/* Right: Titles */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Current */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            background: '#fee2e2',
                            color: '#ef4444',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '700',
                            flexShrink: 0
                        }}>
                            65
                        </div>
                        <div style={{ color: '#334155', fontSize: '14px', fontWeight: '500' }}>
                            {currentTitle}
                        </div>
                    </div>

                    {/* Arrow Divider */}
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <i className="fa-solid fa-arrow-down" style={{ color: '#cbd5e1', fontSize: '14px' }}></i>
                    </div>

                    {/* Suggestion - Editable */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            background: suggestionScore >= 75 ? '#dcfce7' : '#fef3c7',
                            color: suggestionScore >= 75 ? '#16a34a' : '#d97706',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '700',
                            flexShrink: 0
                        }}>
                            {suggestionScore}
                        </div>

                        {isEditing ? (
                            <div style={{ flex: 1, display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <input
                                    type="text"
                                    value={editedTitle}
                                    onChange={(e) => setEditedTitle(e.target.value)}
                                    style={{
                                        flex: 1,
                                        padding: '8px 12px',
                                        border: '2px solid #2563eb',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        color: '#0f172a',
                                        outline: 'none'
                                    }}
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSaveEdit();
                                        if (e.key === 'Escape') handleCancelEdit();
                                    }}
                                />
                                <button
                                    onClick={handleSaveEdit}
                                    style={{
                                        background: '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '6px 12px',
                                        cursor: 'pointer',
                                        fontSize: '12px',
                                        fontWeight: '600'
                                    }}
                                >
                                    <i className="fa-solid fa-check"></i>
                                </button>
                                <button
                                    onClick={handleCancelEdit}
                                    style={{
                                        background: '#f1f5f9',
                                        color: '#64748b',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '6px 12px',
                                        cursor: 'pointer',
                                        fontSize: '12px',
                                        fontWeight: '600'
                                    }}
                                >
                                    <i className="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        ) : (
                            <>
                                <div style={{ color: '#0f172a', fontSize: '14px', fontWeight: '500', flex: 1 }}>
                                    {suggestedTitle}
                                </div>
                                <i
                                    className="fa-solid fa-pen"
                                    style={{ color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}
                                    onClick={handleStartEdit}
                                    title="Edit title"
                                ></i>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                <button
                    onClick={handleRegenerate}
                    disabled={isRegenerating || isEditing}
                    style={{
                        flex: 1,
                        background: isRegenerating ? '#e2e8f0' : '#f1f5f9',
                        border: 'none',
                        color: isRegenerating ? '#94a3b8' : '#475569',
                        padding: '12px',
                        borderRadius: '99px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: isRegenerating || isEditing ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        transition: 'all 0.2s ease'
                    }}
                >
                    <i className={`fa-solid ${isRegenerating ? 'fa-circle-notch fa-spin' : 'fa-rotate'}`}></i>
                    {isRegenerating ? 'Generating...' : 'Regenerate'}
                </button>

                <button
                    onClick={handleApplyTitle}
                    disabled={isApplying || isEditing}
                    style={{
                        flex: 1,
                        background: isApplying || isEditing ? '#93c5fd' : '#2563eb',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '99px',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: isApplying || isEditing ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        transition: 'all 0.2s ease'
                    }}
                >
                    {isApplying ? (
                        <>
                            <i className="fa-solid fa-circle-notch fa-spin"></i>
                            Applying...
                        </>
                    ) : (
                        'Apply Title'
                    )}
                </button>
            </div>
        </div>
    );
}
