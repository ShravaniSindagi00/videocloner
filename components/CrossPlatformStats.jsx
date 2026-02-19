'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { VideoMatcher } from '@/lib/video-matcher';
import { Storage } from '@/lib/storage';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { Variants } from '@/lib/variants';
import { Explainability } from '@/lib/explainability';
import { extractVideoInfo } from '@/lib/utils';
import VideoCard from './VideoCard';


export default function CrossPlatformStats({ video }) {
    const [linkedVideos, setLinkedVideos] = useState([]);
    const [bestPerformerId, setBestPerformerId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [manualLinkUrl, setManualLinkUrl] = useState('');
    const [showLinkInput, setShowLinkInput] = useState(null);
    const [explanation, setExplanation] = useState('');
    const [scanResults, setScanResults] = useState([]);
    const [scanPlatform, setScanPlatform] = useState(null);
    const [scanHandle, setScanHandle] = useState('');

    // Hover states
    const [hoveredLinkCard, setHoveredLinkCard] = useState(null);
    const [hoveredAddCard, setHoveredAddCard] = useState(null);

    useEffect(() => {
        loadMatches();
    }, [video]);

    const loadMatches = async () => {
        setLoading(true);
        // Load manual links first
        let manualLinks = VideoMatcher.getManualLinks(video.id);

        // Sanitize
        manualLinks = manualLinks.map(link => {
            if (!link.metrics) {
                return { ...link, metrics: { engagement: 0, multiplier: 1 } };
            }
            return link;
        });

        const allVideos = Storage.get('sa_videos', []);

        let variants = [...manualLinks];

        // Use Variants helper
        const autoVariants = Variants.getVariants(video, allVideos);
        const blacklisted = VideoMatcher.getBlacklisted(video.id);

        autoVariants.forEach(v => {
            // Only add if not manually linked AND not blacklisted
            if (!variants.find(existing => existing.id === v.id) && !blacklisted.includes(v.id)) {
                variants.push(v);
            }
        });

        setLinkedVideos(variants);

        // Calculate Best Performer
        const allCompared = [video, ...variants];
        if (allCompared.length > 1) {
            const winner = allCompared.reduce((prev, current) => {
                const prevEng = prev.metrics?.engagement || 0;
                const currEng = current.metrics?.engagement || 0;
                return (prevEng > currEng) ? prev : current;
            }, allCompared[0]);

            setBestPerformerId(winner.id);

            // Explanation
            const runnerUp = allCompared.filter(v => v.id !== winner.id).reduce((prev, current) => {
                const prevEng = prev.metrics?.engagement || 0;
                const currEng = current.metrics?.engagement || 0;
                return (prevEng > currEng) ? prev : current;
            }, allCompared.find(v => v.id !== winner.id) || winner);

            if (winner.id !== runnerUp.id) {
                setExplanation(Explainability.explain(winner, runnerUp));
            }
        } else {
            setBestPerformerId(video.id);
            setExplanation('');
        }

        setLoading(false);
    };

    const handleAddManualLink = async (platform) => {
        if (!manualLinkUrl) return;
        setLoading(true);

        try {
            let newVideo = null;
            const info = extractVideoInfo(manualLinkUrl);
            const handle = info?.handle || manualLinkUrl;
            const targetId = info?.id;

            let fetchedVideos = [];
            if (platform === 'tiktok') {
                fetchedVideos = await TikTok.fetchVideos(handle);
            } else if (platform === 'instagram') {
                fetchedVideos = await Instagram.fetchVideos(handle);
            }

            if (targetId && fetchedVideos.length > 0) {
                newVideo = fetchedVideos.find(v => v.id === targetId || v.id.includes(targetId) || (v.videoUrl && v.videoUrl.includes(targetId)));
            }

            if (!newVideo) {
                // Try generic fetch if strict ID match failed but we have handle
                // Or just proceed to fallback
            }

            // Quick metrics fix
            if (newVideo) {
                if (!newVideo.metrics) {
                    const analyzed = Analytics.analyze([newVideo], 3.0, 2000);
                    if (analyzed.length > 0) newVideo = analyzed[0];
                    else newVideo.metrics = { engagement: 0, multiplier: 1 };
                }
            }

            if (!newVideo) {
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

            const linkData = {
                ...newVideo,
                metrics: newVideo.metrics || { engagement: 0, multiplier: 1 },
                matchType: 'manual',
                linkedAt: new Date().toISOString()
            };

            loadMatches();
            setManualLinkUrl('');
            setShowLinkInput(null);

        } catch (e) {
            toast.error('Failed to link video: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    const removeLink = (variantId, isManual) => {
        toast('Remove this linked video?', {
            description: 'Are you sure you want to remove this linked video from the performance comparison?',
            action: {
                label: 'Remove',
                onClick: () => executeRemoveLink(variantId, isManual)
            }
        });
    }

    const executeRemoveLink = (variantId, isManual) => {
        try {
            if (isManual) {
                VideoMatcher.removeManualLink(video.id, variantId);
            } else {
                // If it's auto-detected, we blacklist it so it doesn't show up again
                VideoMatcher.blacklistVariant(video.id, variantId);
            }
            loadMatches();
            toast.success('Linked video removed');
        } catch (error) {
            console.error('Failed to remove link:', error);
            toast.error('Failed to remove link');
        }
    }

    const handleAutoScan = async (platform) => {
        if (!scanHandle) {
            toast.warning('Please enter a handle to scan');
            return;
        }
        setLoading(true);
        setScanResults([]);
        console.log('[CrossPlatformStats] Starting Auto Scan for:', platform, scanHandle);

        try {
            // We need the source transcript. For now, use description as proxy.
            const sourceText = video.description || video.title || '';
            console.log('[CrossPlatformStats] Source text length:', sourceText.length);
            console.log('[CrossPlatformStats] Source published at:', video.publishedAt);

            const res = await fetch('/api/social/match', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sourceTranscript: sourceText,
                    sourcePublishedAt: video.publishedAt,  // NEW: For date filtering
                    targetPlatform: platform,
                    targetHandle: scanHandle,
                    dateWindowDays: 1  // ±1 day
                })
            });

            const data = await res.json();
            console.log('[CrossPlatformStats] Match API response:', data);

            if (data.matches && data.matches.length > 0) {
                setScanResults(data.matches);
            } else {
                toast.info('No matches found', {
                    description: 'Try a different handle or check the console for errors.'
                });
            }
        } catch (e) {
            console.error('[CrossPlatformStats] Auto scan error:', e);
            toast.error('Scan failed: ' + e.message);
        } finally {
            setLoading(false);
            setScanPlatform(null);
        }
    };

    const styles = {
        container: { animation: 'fadeIn 0.5s ease-out' },
        title: { fontSize: '1.125rem', lineHeight: '1.75rem', fontWeight: 600, marginBottom: '1rem' },
        grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' },
        card: (isBest) => ({
            border: isBest ? '1px solid transparent' : '1px solid #bfdbfe',
            borderRadius: '0.5rem',
            padding: '0.5rem',
            position: 'relative',
            backgroundColor: isBest ? '#fffbeb' : '#eff6ff',
            boxShadow: isBest ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none',
            borderColor: isBest ? '#fbbf24' : '#bfdbfe',
            outline: isBest ? '2px solid #fef3c7' : 'none',
        }),
        bestPerformerBadge: {
            position: 'absolute', top: '-0.75rem', left: '50%', transform: 'translateX(-50%)',
            backgroundColor: '#f59e0b', color: 'white', padding: '0.25rem 0.75rem',
            borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            zIndex: 30, display: 'flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap'
        },
        trophyIcon: { color: '#fde68a' },
        originalBadge: {
            position: 'absolute', top: '0.5rem', right: '0.5rem', fontSize: '0.75rem', fontWeight: 700,
            color: '#2563eb', backgroundColor: '#dbeafe', padding: '0.25rem 0.5rem', borderRadius: '0.25rem',
        },
        linkedCard: (id, isBest) => ({
            border: '1px solid', borderColor: isBest ? '#fbbf24' : '#e5e7eb', borderRadius: '0.5rem',
            position: 'relative', backgroundColor: 'white', overflow: 'hidden', outline: isBest ? '2px solid #fef3c7' : 'none',
            boxShadow: isBest ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none',
            zIndex: isBest ? 10 : 'auto',
        }),
        removeButton: (isHovered) => ({
            position: 'absolute', top: '0.5rem', right: '0.5rem', color: 'white', backgroundColor: 'rgba(0, 0, 0, 0.5)',
            width: '2rem', height: '2rem', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 20, cursor: 'pointer', border: 'none', backdropFilter: 'blur(4px)', transition: 'opacity 0.2s, background-color 0.2s',
            opacity: isHovered ? 1 : 0,
        }),
        manualBadgeContainer: { position: 'absolute', top: '0.5rem', left: '0.5rem', zIndex: 20 },
        manualBadge: {
            backgroundColor: '#2563eb', color: 'white', padding: '0.125rem 0.5rem', borderRadius: '0.25rem',
            fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        },
        addCard: (platform) => ({
            border: '2px dashed', borderColor: hoveredAddCard === platform ? '#93c5fd' : '#e5e7eb', borderRadius: '0.5rem',
            padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
            transition: 'border-color 0.2s', minHeight: '200px',
        }),
        platformIcon: { fontSize: '1.875rem', lineHeight: '2.25rem', marginBottom: '0.75rem', color: '#d1d5db' },
        inputContainer: { width: '100%' },
        input: { width: '100%', padding: '0.5rem', border: '1px solid #e5e7eb', borderRadius: '0.25rem', marginBottom: '0.5rem', fontSize: '0.875rem' },
        buttonGroup: { display: 'flex', gap: '0.5rem', justifyContent: 'center' },
        confirmButton: {
            padding: '0.25rem 0.75rem', backgroundColor: '#2563eb', color: 'white', borderRadius: '0.25rem', fontSize: '0.875rem', border: 'none', cursor: 'pointer',
        },
        cancelButton: {
            padding: '0.25rem 0.75rem', backgroundColor: '#e5e7eb', color: '#374151', borderRadius: '0.25rem', fontSize: '0.875rem', border: 'none', cursor: 'pointer',
        },
        noLinkText: { color: '#6b7280', fontSize: '0.875rem', marginBottom: '0.75rem', margin: 0 },
        addLinkButton: { color: '#2563eb', fontWeight: 500, fontSize: '0.875rem', textDecoration: 'none', border: 'none', background: 'none', cursor: 'pointer', padding: 0 },
        explanationBox: {
            marginTop: '2rem', padding: '1.5rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '0.5rem',
            color: '#166534', fontSize: '0.95rem', lineHeight: '1.5', display: 'flex', gap: '1rem', alignItems: 'flex-start'
        }
    };

    return (
        <div style={styles.container}>
            <div className="flex items-center justify-between mb-4">
                <h3 style={{ ...styles.title, marginBottom: 0 }}>Cross-Platform Performance</h3>
                <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    Data Source: {linkedVideos.some(v => v.provenance === 'mock') ? 'Simulated & Real' : 'Real-Verified'}
                </span>
            </div>

            <div style={styles.grid}>
                {/* Source Video */}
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
                            onClick={() => removeLink(v.id, v.matchType === 'manual')}
                            style={styles.removeButton(hoveredLinkCard === v.id)}
                            title="Remove link"
                        >
                            <i className="fa-solid fa-trash text-xs"></i>
                        </button>

                        {v.matchType === 'manual' && (
                            <div style={styles.manualBadgeContainer}>
                                <span style={styles.manualBadge}>MANUAL LINK</span>
                            </div>
                        )}
                        {v.provenance === 'mock' && (
                            <div style={{ ...styles.manualBadgeContainer, left: 'auto', right: '0.5rem', top: '2.5rem' }}>
                                <span style={{ ...styles.manualBadge, backgroundColor: '#fbbf24', color: '#78350f' }}>MOCK</span>
                            </div>
                        )}

                        <VideoCard video={v} />
                    </div>
                ))}

                {/* Add New Slots if not present */}
                {['tiktok', 'instagram'].map(platform => {
                    const existing = linkedVideos.find(v => v.platform === platform) || (video.platform === platform);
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
                                        <button onClick={() => setShowLinkInput(null)} style={styles.cancelButton}>
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : scanPlatform === platform ? (
                                <div style={styles.inputContainer}>
                                    <input
                                        type="text"
                                        style={styles.input}
                                        placeholder={`Enter ${platform} handle (e.g. @username)...`}
                                        value={scanHandle}
                                        onChange={e => setScanHandle(e.target.value.replace('@', ''))}
                                        autoFocus
                                    />
                                    <div style={styles.buttonGroup}>
                                        <button
                                            onClick={() => handleAutoScan(platform)}
                                            disabled={loading}
                                            style={{
                                                ...styles.confirmButton,
                                                opacity: loading ? 0.7 : 1,
                                                backgroundColor: '#10b981'
                                            }}
                                        >
                                            {loading ? 'Scanning...' : '🔍 Scan'}
                                        </button>
                                        <button onClick={() => setScanPlatform(null)} style={styles.cancelButton}>
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p style={styles.noLinkText}>No {platform} version linked</p>
                                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                                        <button
                                            onClick={() => setShowLinkInput(platform)}
                                            style={{
                                                ...styles.addLinkButton,
                                                textDecoration: hoveredAddCard === platform ? 'underline' : 'none'
                                            }}
                                        >
                                            + Manual Link
                                        </button>
                                        <button
                                            onClick={() => setScanPlatform(platform)}
                                            style={{
                                                ...styles.addLinkButton,
                                                color: '#10b981'
                                            }}
                                        >
                                            🔍 Auto Scan
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Explanation Section */}
            {explanation && (
                <div style={styles.explanationBox}>
                    <i className="fa-solid fa-lightbulb mt-1 text-lg"></i>
                    <div>
                        <strong className="block mb-1">Performance Insight</strong>
                        {explanation}
                    </div>
                </div>
            )}

            {/* Scan Results Section */}
            {scanResults.length > 0 && (
                <div style={{ marginTop: '2rem' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: '#10b981' }}>
                        🔍 Scan Results ({scanResults.length} potential matches)
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                        {scanResults.map((result, idx) => (
                            <div key={idx} style={{
                                border: '1px solid #d1fae5',
                                borderRadius: '0.5rem',
                                padding: '1rem',
                                backgroundColor: '#ecfdf5'
                            }}>
                                <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem' }}>
                                    <img
                                        src={result.video.thumbnail}
                                        alt={result.video.title}
                                        style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '0.25rem' }}
                                    />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontWeight: 500, fontSize: '0.875rem', lineHeight: 1.3, margin: 0 }}>
                                            {result.video.title.substring(0, 60)}...
                                        </p>
                                        <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0.25rem 0' }}>
                                            {result.video.views?.toLocaleString()} views • {result.video.likes?.toLocaleString()} likes
                                        </p>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <span style={{
                                        backgroundColor: result.similarityScore >= 40 ? '#10b981' : result.similarityScore >= 25 ? '#f59e0b' : '#ef4444',
                                        color: 'white',
                                        padding: '0.125rem 0.5rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600
                                    }}>
                                        {result.similarityScore}% Match
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                                        {result.pacing} WPM
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.75rem', color: '#374151', margin: 0, lineHeight: 1.4 }}>
                                    "{result.transcriptSnippet}"
                                </p>
                                <button
                                    onClick={() => {
                                        VideoMatcher.addManualLink(video.id, {
                                            ...result.video,
                                            metrics: { engagement: result.similarityScore / 100, multiplier: 1 },
                                            matchType: 'auto-scan',
                                            similarityScore: result.similarityScore
                                        });
                                        setScanResults([]);
                                        loadMatches();
                                    }}
                                    style={{
                                        marginTop: '0.75rem',
                                        padding: '0.5rem 1rem',
                                        backgroundColor: '#2563eb',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '0.25rem',
                                        cursor: 'pointer',
                                        fontSize: '0.875rem',
                                        width: '100%'
                                    }}
                                >
                                    + Link This Video
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}        </div>
    );
}
