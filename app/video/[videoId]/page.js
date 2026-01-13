'use client';


import { useState, use, useEffect } from 'react';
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

export default function VideoDetailPage({ params }) {
    const { videoId } = use(params);
    const router = useRouter();
    const [activeSection, setActiveSection] = useState('actions');
    const [showBrief, setShowBrief] = useState(false);
    const [showRepurpose, setShowRepurpose] = useState(false);

    // Lazy transcript state
    const [transcriptText, setTranscriptText] = useState(null);
    const [transcriptLoading, setTranscriptLoading] = useState(false);
    const [transcriptFetched, setTranscriptFetched] = useState(false);

    // Custom hook encapsulates data fetching logic
    const { video, loading, analysis, analysisLoading } = useVideoDetail(videoId);

    // Lazy load transcript ONLY when user clicks on the Transcript tab
    useEffect(() => {
        if (activeSection === 'transcript' && video && !transcriptFetched) {
            const fetchTranscript = async () => {
                setTranscriptLoading(true);
                try {
                    console.log('Fetching transcript for video:', video);
                    const platform = video.platform || 'youtube';
                    let url = video.videoUrl;

                    if (!url) {
                        if (platform === 'youtube') {
                            url = `https://youtube.com/watch?v=${video.id}`;
                        } else if (platform === 'tiktok') {
                            // Construct TikTok URL if missing
                            const handle = video.authorHandle || video.channelTitle; // Fallback to channelTitle if handle missing
                            url = `https://www.tiktok.com/@${handle}/video/${video.id}`;
                        } else {
                            url = video.id;
                        }
                    }

                    const res = await fetch('/api/social/transcript', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ videoId: video.id, url, platform })
                    });
                    const data = await res.json();
                    if (data.success && data.transcript) {
                        setTranscriptText(data.transcript);
                    } else {
                        setTranscriptText("Transcript could not be loaded.");
                    }
                } catch (e) {
                    console.error('Transcript fetch error:', e);
                    setTranscriptText("Error loading transcript.");
                } finally {
                    setTranscriptLoading(false);
                    setTranscriptFetched(true);
                }
            };
            fetchTranscript();
        }
    }, [activeSection, video, transcriptFetched]);

    const handleNavigate = (view) => {
        router.push('/');
    };

    if (loading) return (
        <Layout currentView="videos" onNavigate={handleNavigate}>
            <div className="p-8 text-center">Loading video details...</div>
        </Layout>
    );

    if (!video) return (
        <Layout currentView="videos" onNavigate={handleNavigate}>
            <div className="p-8 text-center">
                <h2>Video not found</h2>
                <Link href="/" className="text-blue-600 hover:underline">Return to Dashboard</Link>
            </div>
        </Layout>
    );

    // View logic / Transformations
    const daysAgo = Math.floor((new Date() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24));
    const engPercent = (video.metrics.engagement * 100).toFixed(0);
    const useStandardImg = video.platform === 'tiktok' || video.platform === 'instagram';

    // Build a transcript-specific analysis object for the Transcript component
    const transcriptAnalysis = transcriptText ? { fullText: transcriptText } : null;

    return (
        <Layout currentView="videos" onNavigate={handleNavigate}>
            <div className="view-container" style={{ padding: '32px' }}>
                <Header video={video} daysAgo={daysAgo} />


                <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 mt-6">

                    <VideoPlayer
                        analysis={analysis}
                        analysisLoading={analysisLoading}
                        video={video}
                        useStandardImg={useStandardImg}
                    />

                    <div className="flex flex-col gap-8">
                        <VideoNavigation activeSection={activeSection} setActiveSection={setActiveSection} />
                        {/* Conditional rendering managed by parent */}
                        {activeSection === 'actions' && (
                            <>
                                <Actions
                                    analysis={analysis}
                                    analysisLoading={analysisLoading}
                                    onGenerateBrief={() => setShowBrief(true)}
                                />

                                {/* Quick Action Buttons */}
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

                                    <button
                                        onClick={() => {
                                            const videoUrl = `https://youtu.be/${videoId}`;
                                            const niche = video.channelTitle || '';
                                            router.push(`/blueprint-studio?video=${encodeURIComponent(videoUrl)}&niche=${encodeURIComponent(niche)}`);
                                        }}
                                        style={{
                                            flex: 1,
                                            padding: '12px 20px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: 'linear-gradient(135deg, #FF3CAC 0%, #784BA0 50%, #2B86C5 100%)',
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
                                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                                        Clone Structure
                                    </button>
                                </div>
                            </>
                        )}

                        {(activeSection === 'actions' || activeSection === 'metrics') && (
                            <Metrics video={video} engPercent={engPercent} />
                        )}

                        {activeSection === 'description' && (
                            <Description video={video} analysis={analysis} />
                        )}

                        {activeSection === 'transcript' && (
                            <Transcript analysis={transcriptAnalysis} analysisLoading={transcriptLoading} />
                        )}

                        {activeSection === 'cross-platform' && (
                            <CrossPlatformStats video={video} />
                        )}

                        {activeSection === 'dna' && (
                            <ViralDNA video={video} analysis={analysis} />
                        )}
                    </div>
                </div>
            </div>

            <CreativeBrief
                video={video}
                isOpen={showBrief}
                onClose={() => setShowBrief(false)}
            />

            {showRepurpose && (
                <RepurposeButton
                    video={video}
                    isOpen={showRepurpose}
                    onClose={() => setShowRepurpose(false)}
                />
            )}
        </Layout>
    );
}
