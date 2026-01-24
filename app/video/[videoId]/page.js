'use client';

import { useState, use, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import Layout from '@/components/Layout';

import { useVideoDetail } from '@/hooks/useVideoDetail';
import Header from '@/components/Header';
import VideoNavigation from '@/components/VideoNavigation';
import VideoPlayer from '@/components/VideoPlayer';
import Actions from '@/components/Actions';
import Metrics from '@/components/Metrics';
import Description from '@/components/Description';
import Transcript from '@/components/Transcript';
import CrossPlatformStats from '@/components/CrossPlatformStats';
import ViralDNA from '@/components/video/ViralDNA';
import CreativeBrief from '@/components/video/CreativeBrief';
import RepurposeButton from '@/components/RepurposeButton';
import useAuth from '@/hooks/useAuth';

export default function VideoDetailPage({ params }) {
  const { videoId } = use(params);
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('actions');
  const [showBrief, setShowBrief] = useState(false);
  const [showRepurpose, setShowRepurpose] = useState(false);

  const [transcriptText, setTranscriptText] = useState(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);
  const [transcriptFetched, setTranscriptFetched] = useState(false);

const { user } = useAuth();
const { video, loading, analysis, analysisLoading, userId } = useVideoDetail(videoId, user?.id);

  const [enrichedVideo, setEnrichedVideo] = useState(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentFetched, setContentFetched] = useState(false);

  useEffect(() => {
    setEnrichedVideo(null);
    setContentLoading(false);
    setContentFetched(false);
    setTranscriptText(null);
    setTranscriptLoading(false);
    setTranscriptFetched(false);
  }, [videoId]);

  const fetchMissingContent = useCallback(async () => {
    if (!video) return;
    if (!video?.id) return;
    if (contentFetched) return;

    const missing =
      !video?.title ||
      !video?.thumbnail ||
      !video?.description ||
      !video?.has_content;

    if (!missing) {
      setEnrichedVideo(video);
      setContentFetched(true);
      return;
    }

    setContentLoading(true);

    try {
      const platform = video.platform || 'youtube';

      const qp = new URLSearchParams();
      qp.set('videoId', String(video.id));
      qp.set('platform', String(platform));
      if (userId) qp.set('userId', String(userId));

      const res = await fetch(`/api/video/content?${qp.toString()}`);

      if (!res.ok) {
        setEnrichedVideo(video);
        return;
      }

      const json = await res.json();

      const merged = {
        ...video,
        title: json?.title ?? video.title,
        description: json?.description ?? video.description,
        thumbnail: json?.thumbnail_url ?? video.thumbnail,
        has_content: Boolean(json?.has_content) || video.has_content
      };

      setEnrichedVideo(merged);
    } catch (e) {
      setEnrichedVideo(video);
    } finally {
      setContentFetched(true);
      setContentLoading(false);
    }
  }, [video, contentFetched, userId]);

  useEffect(() => {
    if (!video) return;
    fetchMissingContent();
  }, [video, fetchMissingContent]);

  useEffect(() => {
    if (activeSection === 'transcript' && (enrichedVideo || video) && !transcriptFetched) {
      const fetchTranscript = async () => {
        setTranscriptLoading(true);
        try {
          const vv = enrichedVideo || video;
          const platform = vv.platform || 'youtube';
          let url = vv.videoUrl;

          if (!url) {
            if (platform === 'youtube') {
              url = `https://youtube.com/watch?v=${vv.id}`;
            } else if (platform === 'tiktok') {
              const handle = vv.authorHandle || vv.channelTitle;
              url = `https://www.tiktok.com/@${handle}/video/${vv.id}`;
            } else {
              url = vv.id;
            }
          }

          const res = await fetch('/api/social/transcript', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ videoId: vv.id, url, platform })
          });

          const data = await res.json();
          if (data.success && data.transcript) {
            setTranscriptText(data.transcript);
          } else {
            setTranscriptText('Transcript could not be loaded.');
          }
        } catch (e) {
          setTranscriptText('Error loading transcript.');
        } finally {
          setTranscriptLoading(false);
          setTranscriptFetched(true);
        }
      };

      fetchTranscript();
    }
  }, [activeSection, enrichedVideo, video, transcriptFetched]);

  const handleNavigate = (view) => {
    router.push('/');
  };

  const displayVideo = enrichedVideo || video;

  if (loading) {
    return (
      <Layout currentView="videos" onNavigate={handleNavigate}>
        <div className="p-8 text-center">Loading video details...</div>
      </Layout>
    );
  }

  if (!displayVideo) {
    return (
      <Layout currentView="videos" onNavigate={handleNavigate}>
        <div className="p-8 text-center">
          <h2>Video not found</h2>
          <Link href="/" className="text-blue-600 hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </Layout>
    );
  }

  const daysAgo = Math.floor(
    (new Date() - new Date(displayVideo.publishedAt)) / (1000 * 60 * 60 * 24)
  );
  const engPercent = ((displayVideo.metrics?.engagement || 0) * 100).toFixed(0);
  const useStandardImg =
    displayVideo.platform === 'tiktok' || displayVideo.platform === 'instagram';

  const transcriptAnalysis = transcriptText ? { fullText: transcriptText } : null;

  return (
    <Layout currentView="videos" onNavigate={handleNavigate}>
      <div className="view-container" style={{ padding: '32px' }}>
        <Header video={displayVideo} daysAgo={daysAgo} />

        {contentLoading && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: '#f3f4f6',
              fontSize: '13px',
              color: '#6b7280'
            }}
          >
            Loading missing details...
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 mt-6">
          <VideoPlayer
            analysis={analysis}
            analysisLoading={analysisLoading}
            video={displayVideo}
            useStandardImg={useStandardImg}
          />

                    <div className="flex flex-col gap-8">
                        <VideoNavigation activeSection={activeSection} setActiveSection={setActiveSection} />
                        {/* Conditional rendering managed by parent */}
                        {activeSection === 'actions' && (
                            <>
                                <Actions
                                    video={video}
                                    analysis={analysis}
                                    analysisLoading={analysisLoading}
                                    transcriptText={transcriptText}
                                    transcriptLoading={transcriptLoading}
                                    fetchTranscript={fetchTranscript}
                                    onGenerateBrief={() => setShowBrief(true)}
                                />

                                {/* Hiding Repurpose button for now per user request
                                <div style={{
                                    display: 'flex',
                                    gap: '12px',
                                    marginTop: '16px'
                                }}>
                                    <button
                                        onClick={() => setShowRepurpose(true)}
                                        style={{
                                            flex: 1,
                                            padding: '12px 20px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            transition: 'transform 0.2s'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                        onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <i className="fa-solid fa-recycle"></i>
                                        Repurpose Content
                                    </button>
                                </div>
                                */}
                            </>
                        )}

            {(activeSection === 'actions' || activeSection === 'metrics') && (
              <Metrics video={displayVideo} engPercent={engPercent} />
            )}

            {activeSection === 'description' && (
              <Description video={displayVideo} analysis={analysis} />
            )}

            {activeSection === 'transcript' && (
              <Transcript
                analysis={transcriptAnalysis}
                analysisLoading={transcriptLoading}
              />
            )}

            {activeSection === 'cross-platform' && (
              <CrossPlatformStats video={displayVideo} />
            )}

            {activeSection === 'dna' && (
              <ViralDNA video={displayVideo} analysis={analysis} />
            )}
          </div>
        </div>
      </div>

      <CreativeBrief
        video={displayVideo}
        isOpen={showBrief}
        onClose={() => setShowBrief(false)}
      />

      {showRepurpose && (
        <RepurposeButton
          video={displayVideo}
          isOpen={showRepurpose}
          onClose={() => setShowRepurpose(false)}
        />
      )}
    </Layout>
  );
}
