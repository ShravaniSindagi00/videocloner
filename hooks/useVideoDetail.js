import { useState, useEffect } from 'react';
import { YouTube } from '@/lib/youtube';

export function useVideoDetail(videoId, platform) {
    const [video, setVideo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [analysis, setAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [creators, setCreators] = useState([]);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                // Fetch creators
                const creatorsRes = await fetch('/api/creators');
                let formattedCreators = [];
                if (creatorsRes.ok) {
                    const creatorsData = await creatorsRes.json();
                    formattedCreators = creatorsData.map(c => ({
                        id: c.id,
                        name: c.name,
                        platform: c.platform,
                        subscriberCount: c.subscriber_count,
                        avatar: c.avatar_url,
                        description: c.description
                    }));
                    setCreators(formattedCreators);
                }

                // Fetch video
                const videoRes = await fetch(`/api/video?id=${videoId}`);
                if (videoRes.ok) {
                    const videoData = await videoRes.json();
                    if (videoData && videoData.length > 0) {
                        const v = videoData[0];

                        // Detect if YouTube video is a Short
                        const isShort = v.platform === 'youtube' ? await YouTube.isShort(v.id) : false;

                        // Map snake_case to camelCase and restore analysis_data
                        const mappedVideo = {
                            ...v,
                            isShort,
                            embeddable: v.embeddable !== false, // Default to true if missing
                            creatorId: v.creator_id,
                            publishedAt: v.published_at,
                            thumbnail: v.thumbnail_url,
                            stats: v.analysis_data?.stats || {},
                            metrics: v.analysis_data?.metrics || {
                                engagement: v.likes && v.views ? (v.likes / v.views) : 0
                            },
                            outlier: v.analysis_data?.outlier || {},
                        };

                        // Attach creator info
                        const creator = formattedCreators.find(c => c.id === mappedVideo.creatorId);
                        if (creator) {
                            mappedVideo.channelTitle = creator.name;
                            mappedVideo.authorAvatar = creator.avatar;
                        }

                        setVideo(mappedVideo);
                        fetchAnalysis(mappedVideo);
                    } else {
                        console.error("Video not found:", videoId);
                    }
                }
            } catch (error) {
                console.error("Error fetching video detail:", error);
            } finally {
                setLoading(false);
            }
        }

        if (videoId) {
            fetchData();
        }
    }, [videoId]);

    const fetchAnalysis = async (videoData) => {
        setAnalysisLoading(true);
        try {
            const platform = videoData.platform || 'youtube';
            let identifier = videoData.id;

            if (platform !== 'youtube') {
                const videoUrl = videoData.videoUrl ||
                    (platform === 'tiktok' ? `https://www.tiktok.com/video/${videoData.id}` :
                        platform === 'instagram' ? `https://www.instagram.com/reels/${videoData.id}` :
                            videoData.id);
                identifier = encodeURIComponent(videoUrl);
            }

            const res = await fetch(`/api/analyze/${platform}/${identifier}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description: videoData.description || '',
                    platform: platform
                })
            });

            if (!res.ok) {
                setAnalysis(null);
                return;
            }

            const data = await res.json();
            if (!data.error) {
                setAnalysis(data);
            } else {
                setAnalysis(null);
            }
        } catch (e) {
            console.error('Analysis error:', e);
            setAnalysis(null);
        } finally {
            setAnalysisLoading(false);
        }
    };

    return {
        video,
        loading,
        analysis,
        analysisLoading,
        creators
    };
}
