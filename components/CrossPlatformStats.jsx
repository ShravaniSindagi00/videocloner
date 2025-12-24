'use client';

import { useState, useEffect } from 'react';
import { VideoMatcher } from '@/lib/video-matcher';
import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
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

    useEffect(() => {
        loadMatches();
    }, [video]);

    const loadMatches = async () => {
        setLoading(true);
        const allLinked = [];

        // 1. Load manual links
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

            // Also need to ensure the Creator is known? 
            // The prompt says "ask user to enter channel if channel is not already added".
            // We can check if we track this creator on the new platform.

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

    return (
        <div className="metrics-container animate-fade-in">
            <h3 className="text-lg font-semibold mb-4">Cross-Platform Performance</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Source Video (Current) */}
                <div className={`border rounded-lg p-4 relative ${bestPerformerId === video.id ? 'border-amber-400 bg-amber-50 shadow-md ring-2 ring-amber-100' : 'border-blue-200 bg-blue-50'}`}>
                    {bestPerformerId === video.id && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg z-30 flex items-center gap-1">
                            <i className="fa-solid fa-trophy text-yellow-200"></i> BEST PERFORMER
                        </div>
                    )}
                    <div className="absolute top-2 right-2 text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded">ORIGINAL</div>
                    <VideoCard video={video} />
                </div>

                {/* Linked Videos */}
                {linkedVideos.map((v) => (
                    <div key={v.id} className={`border rounded-lg relative bg-white overflow-hidden group ${bestPerformerId === v.id ? 'border-amber-400 shadow-md ring-2 ring-amber-100 z-10' : 'border-gray-200'}`}>
                        {bestPerformerId === v.id && (
                            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg z-30 flex items-center gap-1">
                                <i className="fa-solid fa-trophy text-yellow-200"></i> BEST PERFORMER
                            </div>
                        )}
                        <button
                            onClick={() => removeLink(v.id)}
                            className="absolute top-2 right-2 text-white bg-black/50 hover:bg-red-600 rounded-full w-8 h-8 flex items-center justify-center z-20 backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100"
                            title="Remove link"
                        >
                            <i className="fa-solid fa-trash text-xs"></i>
                        </button>

                        {v.matchType === 'manual' && (
                            <div className="absolute top-2 left-2 z-20">
                                <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm">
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
                        <div key={platform} className="border-2 border-dashed border-gray-200 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:border-blue-300 transition-colors">
                            <i className={`fa-brands fa-${platform} text-3xl mb-3 text-gray-300`}></i>

                            {showLinkInput === platform ? (
                                <div className="w-full">
                                    <input
                                        type="text"
                                        className="w-full p-2 border rounded mb-2 text-sm"
                                        placeholder={`Paste ${platform} URL...`}
                                        value={manualLinkUrl}
                                        onChange={e => setManualLinkUrl(e.target.value)}
                                        autoFocus
                                    />
                                    <div className="flex gap-2 justify-center">
                                        <button
                                            onClick={() => handleAddManualLink(platform)}
                                            disabled={loading}
                                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                                        >
                                            {loading ? 'Adding...' : 'Link'}
                                        </button>
                                        <button
                                            onClick={() => setShowLinkInput(null)}
                                            className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p className="text-gray-500 text-sm mb-3">No {platform} version linked</p>
                                    <button
                                        onClick={() => setShowLinkInput(platform)}
                                        className="text-blue-600 font-medium text-sm hover:underline"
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
