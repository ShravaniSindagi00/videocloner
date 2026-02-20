'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { repurposeVideoToPost, repurposeToMultiplePlatforms, saveRepurposedPost } from '@/lib/content-repurposing';
import { saveIdea } from '@/lib/idea-inbox';

export default function RepurposeButton({ video, isOpen: externalIsOpen, onClose: externalOnClose }) {
    const [internalIsOpen, setInternalIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [repurposedPosts, setRepurposedPosts] = useState([]);

    // Use external state if provided, otherwise use internal state
    const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
    const setIsOpen = externalOnClose ? (val) => !val && externalOnClose() : setInternalIsOpen;

    const handleRepurpose = async (platform = 'all') => {
        setLoading(true);

        try {
            if (platform === 'all') {
                const result = await repurposeToMultiplePlatforms(video);
                if (result.success) {
                    setRepurposedPosts(result.posts);
                    result.posts.forEach(post => saveRepurposedPost(post));
                }
            } else {
                const result = await repurposeVideoToPost(video, platform);
                if (result.success) {
                    setRepurposedPosts([result.post]);
                    saveRepurposedPost(result.post);
                }
            }
        } catch (error) {
            console.error('Repurpose error:', error);
            toast.error('Failed to repurpose content');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToInbox = (post) => {
        const content = `${post.hook || post.caption}\n\n${post.caption}\n\n${post.hashtags.join(' ')}${post.cta ? '\n\n' + post.cta : ''}`;

        saveIdea({
            content,
            platform: post.platform,
            category: 'repurposed',
            tags: ['repurposed', 'video']
        });
        toast.success('Saved to Idea Inbox!');
    };

    const platformColors = {
        instagram: '#db2777',
        tiktok: '#000000',
        twitter: '#1da1f2',
        youtube: '#dc2626'
    };

    const handleClose = () => {
        setRepurposedPosts([]);
        setIsOpen(false);
        if (externalOnClose) externalOnClose();
    };

    return (
        <>
            {!externalIsOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    style={{
                        padding: '8px 14px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#2563eb',
                        background: '#eff6ff',
                        border: '1px solid #2563eb',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <i className="fa-solid fa-arrows-spin"></i>
                    Repurpose
                </button>
            )}

            {isOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '12px',
                        maxWidth: '600px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflow: 'auto'
                    }}>
                        {/* Header */}
                        <div style={{
                            padding: '24px',
                            borderBottom: '1px solid #e5e7eb',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                                    Repurpose Content
                                </h3>
                                <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                    {video.title || video.snippet?.title}
                                </div>
                            </div>
                            <button
                                onClick={handleClose}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: 'transparent',
                                    color: '#9ca3af',
                                    cursor: 'pointer',
                                    fontSize: '18px'
                                }}
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        {/* Platform Selection */}
                        {repurposedPosts.length === 0 && (
                            <div style={{ padding: '24px' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '16px' }}>
                                    Choose platform:
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    <button
                                        onClick={() => handleRepurpose('all')}
                                        disabled={loading}
                                        style={{
                                            gridColumn: '1 / -1',
                                            padding: '16px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: loading ? '#9ca3af' : '#2563eb',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: loading ? 'not-allowed' : 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        {loading ? (
                                            <>
                                                <i className="fa-solid fa-circle-notch fa-spin"></i>
                                                Repurposing...
                                            </>
                                        ) : (
                                            <>
                                                <i className="fa-solid fa-wand-magic-sparkles"></i>
                                                All Platforms
                                            </>
                                        )}
                                    </button>

                                    {['instagram', 'tiktok', 'twitter'].map(platform => (
                                        <button
                                            key={platform}
                                            onClick={() => handleRepurpose(platform)}
                                            disabled={loading}
                                            style={{
                                                padding: '14px',
                                                fontSize: '14px',
                                                fontWeight: '600',
                                                color: '#374151',
                                                background: 'white',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px',
                                                cursor: loading ? 'not-allowed' : 'pointer',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                gap: '8px',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            <i className={`fa-brands fa-${platform}`} style={{ fontSize: '24px', color: platformColors[platform] }}></i>
                                            {platform}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Repurposed Posts */}
                        {repurposedPosts.length > 0 && (
                            <div style={{ padding: '24px' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '16px' }}>
                                    ✨ Repurposed content ready!
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {repurposedPosts.map((post, i) => (
                                        <div
                                            key={i}
                                            style={{
                                                padding: '16px',
                                                background: '#f9fafb',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                                <i
                                                    className={`fa-brands fa-${post.platform}`}
                                                    style={{ fontSize: '18px', color: platformColors[post.platform] }}
                                                ></i>
                                                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827', textTransform: 'capitalize' }}>
                                                    {post.platform}
                                                </span>
                                            </div>

                                            {post.hook && (
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                                    Hook: {post.hook}
                                                </div>
                                            )}

                                            <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                                                {post.caption}
                                            </div>

                                            {post.hashtags && post.hashtags.length > 0 && (
                                                <div style={{ fontSize: '12px', color: '#3b82f6', marginBottom: '8px' }}>
                                                    {post.hashtags.join(' ')}
                                                </div>
                                            )}

                                            {post.cta && (
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#2563eb', marginBottom: '12px' }}>
                                                    CTA: {post.cta}
                                                </div>
                                            )}

                                            <button
                                                onClick={() => handleSaveToInbox(post)}
                                                style={{
                                                    padding: '8px 14px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: '#2563eb',
                                                    background: 'white',
                                                    border: '1px solid #2563eb',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <i className="fa-solid fa-inbox" style={{ marginRight: '6px' }}></i>
                                                Save to Inbox
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
