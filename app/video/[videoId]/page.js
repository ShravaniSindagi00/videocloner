'use client';


import { useState, use } from 'react';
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

export default function VideoDetailPage({ params }) {
    const { videoId } = use(params);
    const router = useRouter();
    const [activeSection, setActiveSection] = useState('actions');
    const [showBrief, setShowBrief] = useState(false);

    // Custom hook encapsulates data fetching logic
    const { video, loading, analysis, analysisLoading } = useVideoDetail(videoId);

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
                            <Actions
                                analysis={analysis}
                                analysisLoading={analysisLoading}
                                onGenerateBrief={() => setShowBrief(true)}
                            />
                        )}

                        {(activeSection === 'actions' || activeSection === 'metrics') && (
                            <Metrics video={video} engPercent={engPercent} />
                        )}

                        {activeSection === 'description' && (
                            <Description video={video} analysis={analysis} />
                        )}

                        {activeSection === 'transcript' && (
                            <Transcript analysis={analysis} analysisLoading={analysisLoading} />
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
        </Layout>
    );
}
