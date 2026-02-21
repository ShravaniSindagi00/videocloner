import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { YouTube } from '@/lib/youtube';
import { deductTokens } from '@/lib/tokens/deductTokens';

export function useVideoDetail(videoId, userId) {
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [creators, setCreators] = useState([]);

  // ✅ PREVENT FLASH: Reset states immediately during render when inputs change
  const [prevIds, setPrevIds] = useState({ videoId, userId });
  if (prevIds.videoId !== videoId || prevIds.userId !== userId) {
    setPrevIds({ videoId, userId });
    setVideo(null);
    if (videoId && userId) {
      setLoading(true);
    }
  }

  const fetchAnalysis = useCallback(async (videoData) => {
    // ✅ Check if we even need to deduct tokens
    if (!videoData.has_unlocked_analysis) {
      const deduction = await deductTokens('ANALYSE_VIDEO');
      if (!deduction.success) {
        if (deduction.required && deduction.available !== undefined) {
          toast.warning(`Insufficient tokens. You need ${deduction.required} tokens but only have ${deduction.available}. Please purchase more credits.`);
        } else {
          toast.error(deduction.error || 'Failed to deduct tokens. Please try again.');
        }
        return;
      }
    }

    setAnalysisLoading(true);

    try {
      const platform = videoData.platform || "youtube";
      let identifier = videoData.id;

      if (platform !== "youtube") {
        const videoUrl =
          videoData.videoUrl ||
          (platform === "tiktok"
            ? `https://www.tiktok.com/video/${videoData.id}`
            : platform === "instagram"
              ? `https://www.instagram.com/reels/${videoData.id}`
              : videoData.id);

        identifier = encodeURIComponent(videoUrl);
      }

      const res = await fetch(`/api/analyze/${platform}/${identifier}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: videoData.description || "",
          platform,
          userId // Pass userId so the backend can unlock it
        }),
      });

      if (!res.ok) {
        setAnalysis(null);
        return;
      }

      const data = await res.json();
      setAnalysis(data?.error ? null : data);

      // If successful, locally mark it unlocked to prevent double-charges on repeat clicks before reload
      if (data && !data.error) {
        setVideo((prev) => prev ? { ...prev, has_unlocked_analysis: true } : prev);
      }
    } catch (e) {
      console.error("Analysis error:", e);
      setAnalysis(null);
    } finally {
      setAnalysisLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    async function fetchData() {
      if (!videoId || !userId) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const creatorsRes = await fetch(`/api/creators?userId=${encodeURIComponent(userId)}`);
        let formattedCreators = [];

        if (creatorsRes.ok) {
          const creatorsData = await creatorsRes.json();
          formattedCreators = (creatorsData || []).map((c) => ({
            id: c.id,
            name: c.name,
            platform: c.platform,
            subscriberCount: c.subscriber_count,
            avatar: c.avatar_url,
            description: c.description,
          }));
          setCreators(formattedCreators);
        }

        // ✅ this is now the correct endpoint
        const videoRes = await fetch(
          `/api/video/detail?videoId=${encodeURIComponent(videoId)}&userId=${encodeURIComponent(userId)}`
        );

        if (!videoRes.ok) {
          console.error("Video detail fetch failed:", await videoRes.text());
          setVideo(null);
          return;
        }

        const v = await videoRes.json();
        const isShort = v.platform === 'youtube' ? await YouTube.isShort(v.id) : false;

        if (!v?.id) {
          console.error("Video not found:", videoId);
          setVideo(null);
          return;
        }

        const mappedVideo = {
          ...v,
          isShort,
          embeddable: v.embeddable !== false, // Default to true if missing
          creatorId: v.creator_id,
          publishedAt: v.published_at,
          thumbnail: v.thumbnail_url,
          stats: v.analysis_data?.stats || {},
          metrics: v.analysis_data?.metrics || {
            engagement: v.likes && v.views ? v.likes / v.views : 0,
          },
          outlier: v.analysis_data?.outlier || {},
          has_content: Boolean(v.has_content),
          has_unlocked_analysis: Boolean(v.has_unlocked_analysis),
        };

        const creator = formattedCreators.find((c) => c.id === mappedVideo.creatorId);
        if (creator) {
          mappedVideo.channelTitle = creator.name;
          mappedVideo.authorAvatar = creator.avatar;
        }

        setVideo(mappedVideo);

        // fetchAnalysis(mappedVideo); // REMOVED auto-trigger
      } catch (error) {
        console.error("Error fetching video detail:", error);
        setVideo(null);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [videoId, userId]); // Removed fetchAnalysis from deps

  return {
    video,
    loading,
    analysis,
    analysisLoading,
    runAnalysis: () => video && fetchAnalysis(video),
    creators,
    userId,
  };
}
