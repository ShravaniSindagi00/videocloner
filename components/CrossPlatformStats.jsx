'use client';

import { useState, useEffect } from 'react';
import { VideoMatcher } from '@/lib/video-matcher';
import { Storage } from '@/lib/storage';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { extractVideoInfo } from '@/lib/utils';
import VideoCard from './VideoCard';

export default function CrossPlatformStats({ video, creators }) {
    const [linkedVideos, setLinkedVideos] = useState([]);
    const [bestPerformerId, setBestPerformerId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [manualLinkUrl, setManualLinkUrl] = useState('');
    const [showLinkInput, setShowLinkInput] = useState(null); // 'tiktok' | 'instagram' | null

    // Hover states
    const [hoveredLinkCard, setHoveredLinkCard] = useState(null);
    const [hoveredAddCard, setHoveredAddCard] = useState(null);

    useEffect(() => {
        loadMatches();
    }, [video]);

    const loadMatches = async () => {
        setLoading(true);
        const allLinked = [];

        // 1. Load manual links and sanitize
        let manualLinks = VideoMatcher.getManualLinks(video.id);

        // Retroactive fix for bad data in storage
        manualLinks = manualLinks.map(link => {
            if (!link.metrics) {
                return { ...link, metrics: { engagement: 0, multiplier: 1 } };
            }
            return link;
        });

        allLinked.push(...manualLinks);

        // 2. Auto-discovery
        // Load all known videos from storage
        const allVideos = Storage.get('sa_videos', []);

        // Helper to normalize strings for fuzzy matching
        const normalize = (s) => s?.toLowerCase().replace(/[^\w\s]/g, '') || '';
        const sourceTitle = normalize(video.title);
        const sourceCreator = normalize(video.channelTitle); // e.g. "mkbhd"

        // Filter candidates: different platform, matching creator AND content
        const candidates = allVideos.filter(v => v.id !== video.id && v.platform !== video.platform);

        const autoMatches = candidates.filter(candidate => {
            const cTitle = normalize(candidate.title);
            const cCreator = normalize(candidate.channelTitle);

            // 1. Creator Check: Must be the same creator (approximate match)
            // e.g. "MKBHD" (YT) matches "mkbhd" (IG)
            const creatorMatch = sourceCreator === cCreator ||
                sourceCreator.includes(cCreator) ||
                cCreator.includes(sourceCreator);

            if (!creatorMatch) return false;

            // 2. Content Check: Title similarity
            // If titles share significant words or is contained
            if (sourceTitle.includes(cTitle) || cTitle.includes(sourceTitle)) return true;

            return false;
        }).map(m => {
            // Sanitize auto-matches too just in case
            const metrics = m.metrics || { engagement: 0, multiplier: 1 };
            return { ...m, metrics, matchType: 'auto' };
        });

        // Deduplicate: Manual matches take precedence
        const linkedIds = new Set(allLinked.map(l => l.id));

        autoMatches.forEach(m => {
            if (!linkedIds.has(m.id)) {
                allLinked.push(m);
                linkedIds.add(m.id);
            }
        });

        setLinkedVideos(allLinked);

        // Calculate Best Performer
        const allCompared = [video, ...allLinked];
        if (allCompared.length > 1) {
            const winner = allCompared.reduce((prev, current) => {
                return (prev.views > current.views) ? prev : current
            });
            setBestPerformerId(winner.id);
        } else {
            setBestPerformerId(null);
        }

        setLoading(false);
    };

    const handleAddManualLink = async (platform) => {
        if (!manualLinkUrl) return;
        setLoading(true);

        try {
            let newVideo = null;

            // 1. Parse URL to get handle and ID
            const info = extractVideoInfo(manualLinkUrl);
            const handle = info?.handle || manualLinkUrl; // Fallback to raw string if parse fails (maybe they typed just username)
            const targetId = info?.id;

            // 2. Fetch videos for the *handle* (since we don't have single-video fetch yet)
            let fetchedVideos = [];
            if (platform === 'tiktok') {
                fetchedVideos = await TikTok.fetchVideos(handle);
            } else if (platform === 'instagram') {
                fetchedVideos = await Instagram.fetchVideos(handle);
            }

            // 3. Find specific match if ID exists
            if (targetId && fetchedVideos.length > 0) {
                newVideo = fetchedVideos.find(v => v.id === targetId || v.id.includes(targetId) || (v.videoUrl && v.videoUrl.includes(targetId)));
            }

            // 4. Ensure metrics are populated
            if (newVideo) {
                // If fetched from API, it might not have metrics calculated or 'metrics' object at all
                if (!newVideo.metrics) {
                    // Quick analysis on the single item (or context of fetched items)
                    const analyzed = Analytics.analyze([newVideo]);
                    if (analyzed.length > 0) {
                        newVideo = analyzed[0];
                    } else {
                        // Fallback defaults if analyze fails for some reason
                        newVideo.metrics = { engagement: 0, multiplier: 1 };
                    }
                }
            }

            // 5. Fallback: If not found in recent list, use what we have in URL
            if (!newVideo) {
                // Try to construct a valid object based on parses
                newVideo = {
                    id: targetId || manualLinkUrl,
                    title: 'Linked Video' + (handle ? ` (@${handle})` : ''),
                    platform: platform,
                    thumbnail: platform === 'tiktok' ? 'https://sf16-sg.tiktokcdn.com/obj/eden-sg/uhtyvueh7nulogpoguhm/tiktok-icon2.png' : '',
                    views: 0,
                    metrics: { engagement: 0, multiplier: 1 },
                    channelTitle: handle || 'Unknown',
                    videoUrl: manualLinkUrl,
                    publishedAt: new Date().toISOString()
                };
            }

            // 6. Save
            const linkData = {
                ...newVideo,
                metrics: newVideo.metrics || { engagement: 0, multiplier: 1 }, // Double check safety
                matchType: 'manual',
                linkedAt: new Date().toISOString()
            };

            const updated = VideoMatcher.addManualLink(video.id, linkData);
            setLinkedVideos(updated);

            // Re-calc best performer immediately
            const allCompared = [video, ...updated];
            const winner = allCompared.reduce((prev, current) => {
                return (prev.views > current.views) ? prev : current
            });
            setBestPerformerId(winner.id);

            setManualLinkUrl('');
            setShowLinkInput(null);

        } catch (e) {
            alert('Failed to link video: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    const removeLink = (linkId) => {
        if (!confirm('Remove this link?')) return;
        const updated = VideoMatcher.removeManualLink(video.id, linkId);
        setLinkedVideos(updated);
    }

    const styles = {
        container: {
            animation: 'fadeIn 0.5s ease-out'
        },
        title: {
            fontSize: '1.125rem',
            lineHeight: '1.75rem',
            fontWeight: 600,
            marginBottom: '1rem',
        },
        grid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1rem',
        },
        card: (isBest) => ({
            border: isBest ? '1px solid transparent' : '1px solid #bfdbfe',
            borderRadius: '0.5rem',
            padding: '0.5rem',
            position: 'relative',
            backgroundColor: isBest ? '#fffbeb' : '#eff6ff',
            boxShadow: isBest ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none',
            // Mimic ring-2 ring-amber-100 logic roughly with border/outline if needed, 
            // but border-amber-400 is usually enough visual distinction.
            borderColor: isBest ? '#fbbf24' : '#bfdbfe',
            outline: isBest ? '2px solid #fef3c7' : 'none',
        }),
        bestPerformerBadge: {
            position: 'absolute',
            top: '-0.75rem',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#f59e0b',
            color: 'white',
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            whiteSpace: 'nowrap'
        },
        trophyIcon: {
            color: '#fde68a'
        },
        originalBadge: {
            position: 'absolute',
            top: '0.5rem',
            right: '0.5rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#2563eb',
            backgroundColor: '#dbeafe',
            padding: '0.25rem 0.5rem',
            borderRadius: '0.25rem',
        },
        linkedCard: (id, isBest) => ({
            border: '1px solid',
            borderColor: isBest ? '#fbbf24' : '#e5e7eb',
            borderRadius: '0.5rem',
            position: 'relative',
            backgroundColor: 'white',
            overflow: 'hidden',
            outline: isBest ? '2px solid #fef3c7' : 'none',
            boxShadow: isBest ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none',
            zIndex: isBest ? 10 : 'auto',
        }),
        removeButton: (isHovered) => ({
            position: 'absolute',
            top: '0.5rem',
            right: '0.5rem',
            color: 'white',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            width: '2rem',
            height: '2rem',
            borderRadius: '9999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
            cursor: 'pointer',
            border: 'none',
            backdropFilter: 'blur(4px)',
            transition: 'opacity 0.2s, background-color 0.2s',
            opacity: isHovered ? 1 : 0,
        }),
        manualBadgeContainer: {
            position: 'absolute',
            top: '0.5rem',
            left: '0.5rem',
            zIndex: 20,
        },
        manualBadge: {
            backgroundColor: '#2563eb',
            color: 'white',
            padding: '0.125rem 0.5rem',
            borderRadius: '0.25rem',
            fontSize: '10px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        },
        addCard: (platform) => ({
            border: '2px dashed',
            borderColor: hoveredAddCard === platform ? '#93c5fd' : '#e5e7eb',
            borderRadius: '0.5rem',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            transition: 'border-color 0.2s',
            minHeight: '200px', // approximate height to match others
        }),
        platformIcon: {
            fontSize: '1.875rem',
            lineHeight: '2.25rem',
            marginBottom: '0.75rem',
            color: '#d1d5db',
        },
        inputContainer: {
            width: '100%',
        },
        input: {
            width: '100%',
            padding: '0.5rem',
            border: '1px solid #e5e7eb',
            borderRadius: '0.25rem',
            marginBottom: '0.5rem',
            fontSize: '0.875rem',
        },
        buttonGroup: {
            display: 'flex',
            gap: '0.5rem',
            justifyContent: 'center',
        },
        confirmButton: {
            padding: '0.25rem 0.75rem',
            backgroundColor: '#2563eb',
            color: 'white',
            borderRadius: '0.25rem',
            fontSize: '0.875rem',
            border: 'none',
            cursor: 'pointer',
        },
        cancelButton: {
            padding: '0.25rem 0.75rem',
            backgroundColor: '#e5e7eb',
            color: '#374151',
            borderRadius: '0.25rem',
            fontSize: '0.875rem',
            border: 'none',
            cursor: 'pointer',
        },
        noLinkText: {
            color: '#6b7280',
            fontSize: '0.875rem',
            marginBottom: '0.75rem',
            margin: 0,
        },
        addLinkButton: {
            color: '#2563eb',
            fontWeight: 500,
            fontSize: '0.875rem',
            textDecoration: 'none',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            padding: 0,
        },
    };

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>Cross-Platform Performance</h3>

            <div style={styles.grid}>
                {/* Source Video (Current) */}
                <div style={styles.card(bestPerformerId === video.id)}>
                    {bestPerformerId === video.id && (
                        <div style={styles.bestPerformerBadge}>
                            <i className="fa-solid fa-trophy" style={styles.trophyIcon}></i> BEST PERFORMER
                        </div>
                    )}
                    <div style={styles.originalBadge}>ORIGINAL</div>
                    <VideoCard video={video} />
                </div>

                {/* Linked Videos */}
                {linkedVideos.map((v) => (
                    <div
                        key={v.id}
                        style={styles.linkedCard(v.id, bestPerformerId === v.id)}
                        onMouseEnter={() => setHoveredLinkCard(v.id)}
                        onMouseLeave={() => setHoveredLinkCard(null)}
                    >
                        {bestPerformerId === v.id && (
                            <div style={styles.bestPerformerBadge}>
                                <i className="fa-solid fa-trophy" style={styles.trophyIcon}></i> BEST PERFORMER
                            </div>
                        )}
                        <button
                            onClick={() => removeLink(v.id)}
                            style={styles.removeButton(hoveredLinkCard === v.id)}
                            title="Remove link"
                        >
                            <i className="fa-solid fa-trash text-xs"></i>
                        </button>

                        {v.matchType === 'manual' && (
                            <div style={styles.manualBadgeContainer}>
                                <span style={styles.manualBadge}>
                                    Manual Link
                                </span>
                            </div>
                        )}

                        <VideoCard video={v} />
                    </div>
                ))}

                {/* Add New Slots */}
                {['tiktok', 'instagram'].map(platform => {
                    const existing = linkedVideos.find(v => v.platform === platform);
                    if (existing) return null;

                    return (
                        <div
                            key={platform}
                            style={styles.addCard(platform)}
                            onMouseEnter={() => setHoveredAddCard(platform)}
                            onMouseLeave={() => setHoveredAddCard(null)}
                        >
                            <i className={`fa-brands fa-${platform}`} style={styles.platformIcon}></i>

                            {showLinkInput === platform ? (
                                <div style={styles.inputContainer}>
                                    <input
                                        type="text"
                                        style={styles.input}
                                        placeholder={`Paste ${platform} URL...`}
                                        value={manualLinkUrl}
                                        onChange={e => setManualLinkUrl(e.target.value)}
                                        autoFocus
                                    />
                                    <div style={styles.buttonGroup}>
                                        <button
                                            onClick={() => handleAddManualLink(platform)}
                                            disabled={loading}
                                            style={{
                                                ...styles.confirmButton,
                                                opacity: loading ? 0.7 : 1,
                                                backgroundColor: hoveredAddCard === platform ? '#1d4ed8' : '#2563eb'
                                            }}
                                        >
                                            {loading ? 'Adding...' : 'Link'}
                                        </button>
                                        <button
                                            onClick={() => setShowLinkInput(null)}
                                            style={styles.cancelButton}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p style={styles.noLinkText}>No {platform} version linked</p>
                                    <button
                                        onClick={() => setShowLinkInput(platform)}
                                        style={{
                                            ...styles.addLinkButton,
                                            textDecoration: hoveredAddCard === platform ? 'underline' : 'none'
                                        }}
                                    >
                                        + Add Manual Link
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}


            </div>
        </div>
    );
}
