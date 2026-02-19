'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export default function TagOptimizationCard({ video, tags = [], recommendations = [], onPublish, onDismiss }) {
    const [expanded, setExpanded] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [selectedTags, setSelectedTags] = useState(new Set());

    // Mock strength calculation
    const getTagScore = (tag) => {
        const len = tag.length;
        return ((len * 7) % 50) + 30; // Score between 30-80
    };

    // Combine tags and recommendations for a fuller list if needed
    const allTags = [...tags, ...recommendations];
    // Remove duplicates
    const uniqueTags = [...new Set(allTags)];

    // Logic: If collapsed, show max 5. If expanded, show all.
    const displayedTags = expanded ? uniqueTags : uniqueTags.slice(0, 5);
    const hiddenCount = uniqueTags.length - 5;

    const handleTagToggle = (tag) => {
        const newSelected = new Set(selectedTags);
        if (newSelected.has(tag)) {
            newSelected.delete(tag);
        } else {
            newSelected.add(tag);
        }
        setSelectedTags(newSelected);
    };

    const handleRemoveTag = (tag) => {
        const newSelected = new Set(selectedTags);
        newSelected.delete(tag);
        setSelectedTags(newSelected);
    };

    const handlePublish = async () => {
        const tagsToPublish = selectedTags.size > 0 ? Array.from(selectedTags) : uniqueTags;

        setIsPublishing(true);
        try {
            // In production, this would call YouTube API to update tags
            await new Promise(resolve => setTimeout(resolve, 1000));

            if (onPublish) {
                onPublish(video.id, tagsToPublish);
            }

            toast.success(`Published ${tagsToPublish.length} tags to video!`);
        } catch (error) {
            console.error('Failed to publish tags:', error);
            toast.error('Failed to publish tags. Please try again.');
        } finally {
            setIsPublishing(false);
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
                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Add Missing Tags</h3>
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

            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                {/* Left: Video Info */}
                <div style={{ width: '280px', flexShrink: 0 }}>
                    <img
                        src={video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url}
                        alt={video.snippet?.title}
                        style={{ width: '100%', borderRadius: '12px', marginBottom: '12px', objectFit: 'cover', aspectRatio: '16/9' }}
                    />
                    <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#334155', lineHeight: '1.4' }}>
                        {video.snippet?.title}
                    </h4>
                </div>

                {/* Right: Tags */}
                <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '12px' }}>
                        Click tags to select, then publish selected ({selectedTags.size} selected)
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                        {displayedTags.map((tag, idx) => {
                            const score = getTagScore(tag);
                            const isSelected = selectedTags.has(tag);
                            const color = score >= 60 ? '#10b981' : (score >= 40 ? '#facc15' : '#ef4444');

                            return (
                                <div
                                    key={idx}
                                    onClick={() => handleTagToggle(tag)}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        background: isSelected ? '#eff6ff' : '#f8fafc',
                                        border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                                        padding: '6px 12px',
                                        borderRadius: '8px',
                                        fontSize: '13px',
                                        color: isSelected ? '#2563eb' : '#475569',
                                        gap: '8px',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease'
                                    }}
                                >
                                    <span style={{
                                        color: color,
                                        fontWeight: '700',
                                        minWidth: '16px'
                                    }}>
                                        {score}
                                    </span>
                                    <span>{tag}</span>
                                    <i
                                        className="fa-solid fa-xmark"
                                        style={{ color: '#94a3b8', fontSize: '11px', cursor: 'pointer', marginLeft: '4px' }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemoveTag(tag);
                                        }}
                                    ></i>
                                </div>
                            );
                        })}
                        {!expanded && hiddenCount > 0 && (
                            <div
                                onClick={() => setExpanded(true)}
                                style={{
                                    background: '#f1f5f9',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    color: '#64748b',
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                }}
                            >
                                +{hiddenCount} more
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                {(uniqueTags.length > 5) && (
                    <button
                        onClick={() => setExpanded(!expanded)}
                        style={{
                            flex: 1,
                            background: '#f1f5f9',
                            border: 'none',
                            color: '#475569',
                            padding: '12px',
                            borderRadius: '99px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                        }}
                    >
                        {expanded ? (
                            <>Show less <i className="fa-solid fa-chevron-up"></i></>
                        ) : (
                            <>Show more ({hiddenCount}) <i className="fa-solid fa-chevron-down"></i></>
                        )}
                    </button>
                )}

                <button
                    onClick={handlePublish}
                    disabled={isPublishing}
                    style={{
                        flex: 1,
                        background: isPublishing ? '#93c5fd' : '#2563eb',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '99px',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: isPublishing ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        transition: 'all 0.2s ease'
                    }}
                >
                    {isPublishing ? (
                        <>
                            <i className="fa-solid fa-circle-notch fa-spin"></i>
                            Publishing...
                        </>
                    ) : (
                        <>
                            <i className="fa-solid fa-cloud-arrow-up"></i>
                            Publish {selectedTags.size > 0 ? `(${selectedTags.size})` : 'all'} tags
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
