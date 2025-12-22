'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatNumber, formatDate } from '@/lib/utils';
import { Storage } from '@/lib/storage';



export default function VideoDetailPage({ params }) {
    const router = useRouter();
    // Unwrap params using React.use()
    const { videoId } = use(params);

    const [video, setVideo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [analysis, setAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [activeSection, setActiveSection] = useState('actions');
    const [creators, setCreators] = useState([]);

    useEffect(() => {
        // Load data from localStorage using the correct keys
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
            const res = await fetch(`/api/analyze/${videoData.id}`, {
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

    if (loading) return <div className="p-8 text-center">Loading video details...</div>;
    if (!video) return (
        <div className="p-8 text-center">
            <h2>Video not found</h2>
            <Link href="/" className="text-blue-600 hover:underline">Return to Dashboard</Link>
        </div>
    );

    const creator = creators.find(c => c.id === video.creatorId);
    const daysAgo = Math.floor((new Date() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24));
    const engPercent = (video.metrics.engagement * 100).toFixed(0);

    // Determine standard image usage for thumbnails
    const useStandardImg = video.platform === 'tiktok' || video.platform === 'instagram';

    return (
        <div className="view-container" style={{ padding: '32px' }}>
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold mb-2">{video.title}</h1>
                <div className="flex items-center gap-4 text-gray-600 text-sm">
                    <span className="font-medium text-gray-900">@{video.channelTitle}</span>
                    {video.platform === 'tiktok' ? <i className="fa-brands fa-tiktok"></i> :
                        video.platform === 'instagram' ? <i className="fa-brands fa-instagram"></i> :
                            <i className="fa-brands fa-youtube" style={{ color: 'red' }}></i>}
                    <span>{daysAgo}d ago</span>
                    <Link href="/" className="ml-auto text-blue-600 hover:text-blue-800 text-sm font-medium">
                        <i className="fa-solid fa-arrow-left mr-1"></i> Back
                    </Link>
                </div>
            </div>

            {/* Jump To Nav - Sticky-ish */}
            <div className="video-detail-nav sticky top-0 bg-[#f9fafb] z-10 pt-4">
                <span className="text-sm text-gray-500 mr-2 self-center">Jump to:</span>
                <button
                    className={`nav-pill ${activeSection === 'actions' ? 'active-pill' : ''}`}
                    onClick={() => setActiveSection('actions')}
                >
                    <i className="fa-solid fa-wand-magic-sparkles"></i> Actions
                </button>
                <button
                    className={`nav-pill ${activeSection === 'metrics' ? 'active-pill' : ''}`}
                    onClick={() => setActiveSection('metrics')}
                >
                    <i className="fa-solid fa-chart-simple"></i> Metrics
                </button>
                <button
                    className={`nav-pill ${activeSection === 'description' ? 'active-pill' : ''}`}
                    onClick={() => setActiveSection('description')}
                >
                    <i className="fa-regular fa-file-lines"></i> Description
                </button>
                <button
                    className={`nav-pill ${activeSection === 'transcript' ? 'active-pill' : ''}`}
                    onClick={() => setActiveSection('transcript')}
                >
                    <i className="fa-solid fa-microphone"></i> Transcript
                </button>
                {/* Add other tabs if needed */}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 mt-6">
                {/* Left Column: Player */}
                <div className="flex flex-col gap-4">
                    <div className="bg-black rounded-xl overflow-hidden shadow-lg relative" style={{ aspectRatio: video.platform === 'tiktok' || video.platform === 'instagram' ? '9/16' : '16/9' }}>
                        {video.platform === 'youtube' || video.platform === 'instagram' ? (
                            <iframe
                                width="100%"
                                height="100%"
                                src={video.platform === 'youtube' ? `https://www.youtube.com/embed/${video.id}` : video.videoUrl}
                                frameBorder="0"
                                allowFullScreen
                                style={{ aspectRatio: '16/9', borderRadius: '12px' }}
                            />
                        ) : (
                            // Placeholder for non-embeddable TikTok/Instagram play - usually needs custom player or embed code which is complex.
                            // For now, allow opening original link or showing thumbnail.
                            <div className="relative w-full h-full group cursor-pointer" onClick={() => {
                                let url = '';
                                if (video.platform === 'instagram') {
                                    // Instagram format: https://www.instagram.com/reel/<code>/
                                    url = `https://www.instagram.com/reel/${video.id}/`;
                                } else if (video.platform === 'tiktok') {
                                    // TikTok format: https://www.tiktok.com/@username/video/<id>
                                    url = `https://www.tiktok.com/@${video.channelTitle}/video/${video.id}`;
                                }
                                if (url) window.open(url, '_blank');
                            }}>
                                <img
                                    src={useStandardImg ? `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}` : video.thumbnail}
                                    className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity"
                                    referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                                        <i className="fa-solid fa-play text-white text-2xl ml-1"></i>
                                    </div>
                                </div>
                                <div className="absolute bottom-4 left-4 text-white text-xs bg-black/50 px-2 py-1 rounded">
                                    Play in new tab <i className="fa-solid fa-external-link-alt ml-1"></i>
                                </div>
                            </div>
                        )}
                    </div>
                    {/* CTA Analysis if missing */}
                    {!analysis && !analysisLoading && (
                        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                            <h3 className="text-gray-900 font-medium mb-2">Get a full analysis</h3>
                            <p className="text-sm text-gray-500 mb-4">Extract transcript, hook, structure, and style.</p>
                            <button
                                onClick={() => fetchAnalysis(video)}
                                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                            >
                                Analyze Video
                            </button>
                            <p className="text-xs text-gray-400 mt-3">2-5 mins • 10 credits</p>
                        </div>
                    )}
                </div>

                {/* Right Column: Details */}
                <div className="flex flex-col gap-8">

                    {/* Actions */}
                    <div id="section-actions" className={`${activeSection === 'actions' ? '' : 'hidden'}`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-wand-magic-sparkles text-blue-600"></i> Actions</h3>
                            <div className="actions-buttons-row">
                                <button className="action-card-btn">
                                    <div className="ac-icon"><i className="fa-solid fa-bolt"></i></div>
                                    <div className="ac-text">Remix idea</div>
                                </button>
                                <button className="action-card-btn">
                                    <div className="ac-icon"><i className="fa-regular fa-folder"></i></div>
                                    <div className="ac-text">Add to project</div>
                                </button>
                                <button className="action-card-btn">
                                    <div className="ac-icon"><i className="fa-solid fa-layer-group"></i></div>
                                    <div className="ac-text">Save to vault</div>
                                </button>
                                <button className="action-card-btn">
                                    <div className="ac-icon"><i className="fa-solid fa-align-left"></i></div>
                                    <div className="ac-text">Create prompt</div>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Metrics */}
                    <div id="section-metrics" className={`${activeSection === 'metrics' || activeSection === 'actions' ? '' : 'hidden'}`}>
                        {/* Always show metrics if actions is main, or if specifically selected? Use logic from modal or list design */}
                        {/* For page view, maybe stacked is better. Let's respect tabs. */}
                        <div className="bg-white border border-gray-200 rounded-xl p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-chart-simple text-blue-600"></i> Metrics</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="metric-row m-green">
                                    <div className="mr-label font-medium"><i className="fa-solid fa-arrow-trend-up"></i> {video.metrics.multiplier}x outlier score</div>
                                </div>
                                <div className="metric-row m-blue">
                                    <div className="mr-content font-medium"><i className="fa-regular fa-eye"></i> {formatNumber(video.views)} views</div>
                                </div>
                                <div className="metric-row m-orange">
                                    <div className="mr-label font-medium"><i className="fa-solid fa-fire"></i> {engPercent}% engagement rate</div>
                                </div>
                                <div className="metric-row m-purple">
                                    <div className="mr-content font-medium"><i className="fa-regular fa-thumbs-up"></i> {formatNumber(video.likes)} likes</div>
                                </div>
                                <div className="metric-comments-row col-span-full">
                                    <i className="fa-regular fa-comment"></i> {formatNumber(video.comments)} comments
                                </div>
                                <div className="metric-row m-gray col-span-full">
                                    <i className="fa-solid fa-user-group"></i> {creator ? formatNumber(creator.subscriberCount) : 'Unknown'} channel followers
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div id="section-description" className={`${activeSection === 'description' ? '' : 'hidden'}`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-regular fa-file-lines text-blue-600"></i> Description</h3>

                            {analysis?.analysis?.summary && (
                                <div className="summary-box mb-4">
                                    {analysis.analysis.summary}
                                </div>
                            )}
                            <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                                {video.description || 'No description available.'}
                            </div>
                        </div>
                    </div>

                    {/* Transcript */}
                    <div id="section-transcript" className={`${activeSection === 'transcript' ? '' : 'hidden'}`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-microphone text-blue-600"></i> Transcript</h3>
                            <div className="description-box bg-gray-50 p-4 rounded text-sm text-gray-700 max-h-96 overflow-y-auto">
                                {analysisLoading ? (
                                    <p className="italic text-gray-500">Loading transcript...</p>
                                ) : analysis?.fullText ? (
                                    <p>{analysis.fullText}</p>
                                ) : (
                                    <p className="italic text-red-500">Transcript not available or analysis pending.</p>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
