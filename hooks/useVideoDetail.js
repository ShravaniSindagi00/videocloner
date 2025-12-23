import { useState, useEffect } from 'react';
import { Storage } from '@/lib/storage';

export function useVideoDetail(videoId, platform) {
    const [video, setVideo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [analysis, setAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [creators, setCreators] = useState([]);

    useEffect(() => {
        const savedVideos = Storage.get('sa_videos', []);
        const savedCreators = Storage.get('sa_creators', []);

        setCreators(savedCreators);

        const foundVideo = savedVideos.find(v => v.id === videoId);
        if (foundVideo) {
            setVideo(foundVideo);
            fetchAnalysis(foundVideo);
        } else {
            console.error("Video not found in storage:", videoId);
        }
        setLoading(false);
    }, [videoId]);

    const fetchAnalysis = async (videoData) => {
        setAnalysisLoading(true);
        try {
            const identifier = videoData.platform === 'youtube' ? videoData.id : encodeURIComponent(videoData.videoUrl);
            const res = await fetch(`/api/analyze/${videoData.platform}/${identifier}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description: videoData.description || '',
                    platform: videoData.platform || 'youtube'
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
