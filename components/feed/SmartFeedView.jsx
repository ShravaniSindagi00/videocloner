'use client';

import { useState, useEffect } from 'react';
import { StatCard, FeedVideoCard } from './FeedCards';
import TagOptimizationCard from './TagOptimizationCard';
import TitleSuggestionCard from './TitleSuggestionCard';
import GoogleAuthButton from '../auth/GoogleAuthButton';
import FloatingAssistant from '../ai/FloatingAssistant';
import { Storage } from '@/lib/storage';

// Reusable Content Component
export function SmartFeedContent({ data, userVideos }) {
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const currentVideo = userVideos[currentVideoIndex];

    // Handle case where no videos exist
    if (!userVideos || userVideos.length === 0) {
        return <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>No videos found for analysis.</div>;
    }

    const handleNextVideo = () => {
        setCurrentVideoIndex(prev => (prev + 1) % userVideos.length);
    };

    const handlePrevVideo = () => {
        setCurrentVideoIndex(prev => (prev - 1 + userVideos.length) % userVideos.length);
    };

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '40px' }}>

            {/* Header Stats */}
            <div style={{ display: 'flex', gap: '24px', marginBottom: '40px' }}>
                <StatCard
                    label="Subscribers"
                    value={parseInt(data.channel.stats.subscriberCount).toLocaleString()}
                    icon="fa-solid fa-users"
                    color="#2563eb"
                />
                <StatCard
                    label="Total Views"
                    value={parseInt(data.channel.stats.viewCount).toLocaleString()}
                    icon="fa-solid fa-eye"
                    color="#7c3aed" // Purple
                />
            </div>

            {/* Title Details (Top) */}
            <div style={{ marginBottom: '40px' }}>
                <TitleSuggestionCard video={currentVideo} />
            </div>

            {/* Video Navigation Dots (Middle) */}
            {userVideos.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
                    <button onClick={handlePrevVideo} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                        <i className="fa-solid fa-chevron-left"></i>
                    </button>
                    {userVideos.slice(0, 5).map((_, idx) => (
                        <div key={idx} style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: idx === currentVideoIndex ? '#2563eb' : '#d1d5db',
                            transition: 'background 0.2s'
                        }}></div>
                    ))}
                    <button onClick={handleNextVideo} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                        <i className="fa-solid fa-chevron-right"></i>
                    </button>
                </div>
            )}

            {/* Tag Optimization (Middle) */}
            <TagOptimizationCard
                video={currentVideo}
                tags={currentVideo?.tags || []}
                recommendations={data.niche.topTags}
            />

            {/* Niche Outliers Carousel (Bottom) */}
            <div style={{ marginBottom: '24px', marginTop: '40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>Niche Outliers</h3>
                    <a href="#" style={{ fontSize: '13px', color: '#2563eb', fontWeight: '600' }}>View All</a>
                </div>
                <div style={{
                    display: 'flex',
                    gap: '16px',
                    overflowX: 'auto',
                    paddingBottom: '16px',
                    scrollbarWidth: 'none'
                }}>
                    {/* Mock Outliers - In real app, pass `data.videos` or similar */}
                    <FeedVideoCard video={{ title: 'How I Grew my Channel', channelName: 'Viral Competitor', views: '1.2M', thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg' }} />
                    <FeedVideoCard video={{ title: 'Stop Doing This on YouTube', channelName: 'YouTube Tips', views: '800K', thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg' }} />
                    <FeedVideoCard video={{ title: 'My Analytics Revealed', channelName: 'Data Nerd', views: '500K', thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg' }} />
                </div>
            </div>

            {/* Floating Assistant */}
            <FloatingAssistant context={{
                channelName: data.channel.title,
                subscriberCount: data.channel.stats.subscriberCount,
                viewCount: data.channel.stats.viewCount,
                videoTitle: currentVideo?.snippet?.title,
                niche: data.niche.primary
            }} />
        </div>
    );
}

export default function SmartFeedView() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [userVideos, setUserVideos] = useState([]);

    useEffect(() => {
        fetchData();
    }, []);

    // Sync YouTube channel data to My Social storage
    const syncToMySocial = (auditData) => {
        if (!auditData?.channel) return;

        const stats = auditData.channel.stats || {};
        const youtubeData = {
            username: auditData.channel.title,
            displayName: auditData.channel.title,
            avatar: auditData.channel.thumbnail,
            followers: parseInt(stats.subscriberCount) || 0,
            views: parseInt(stats.viewCount) || 0,
            posts: parseInt(stats.videoCount) || 0,
            platform: 'youtube',
            syncedAt: new Date().toISOString()
        };

        // Update sa_real_stats
        const existingStats = Storage.get('sa_real_stats', {});
        existingStats.youtube = youtubeData;
        Storage.set('sa_real_stats', existingStats);

        // Update sa_connections
        const connections = Storage.get('sa_connections', { youtube: false, instagram: false, tiktok: false, twitter: false });
        connections.youtube = true;
        Storage.set('sa_connections', connections);

        console.log('✅ YouTube data synced to My Social:', youtubeData);
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/youtube/audit'); // Reusing existing audit endpoint for base data
            if (res.status === 401) {
                setIsAuthenticated(false);
                setLoading(false);
                return;
            }
            if (!res.ok) throw new Error('Failed to fetch data');

            const json = await res.json();
            setData(json);
            setIsAuthenticated(true);

            // Sync YouTube data to My Social
            syncToMySocial(json);

            // Use the REAL videos returned from the updated Audit API
            if (json.videos && Array.isArray(json.videos) && json.videos.length > 0) {
                const processedVideos = json.videos.map(v => ({
                    ...v,
                    tags: v.tags || []
                }));
                setUserVideos(processedVideos);
            } else {
                setUserVideos([]);
            }

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Smart Feed...</div>;

    if (!isAuthenticated) {
        return (
            <div style={{
                maxWidth: '550px',
                margin: '80px auto',
                textAlign: 'center',
                padding: '48px 40px',
                background: 'white',
                borderRadius: '20px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 4px 24px rgba(0, 0, 0, 0.06)'
            }}>
                {/* Icon */}
                <div style={{
                    width: '88px',
                    height: '88px',
                    background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 28px',
                    color: '#2563eb',
                    fontSize: '36px'
                }}>
                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                </div>

                {/* Headline */}
                <h2 style={{
                    fontSize: '26px',
                    fontWeight: '700',
                    color: '#111827',
                    marginBottom: '12px',
                    lineHeight: '1.3'
                }}>
                    Unlock Your Smart Feed
                </h2>

                {/* Description */}
                <p style={{
                    color: '#6b7280',
                    fontSize: '15px',
                    marginBottom: '28px',
                    lineHeight: '1.7',
                    maxWidth: '420px',
                    margin: '0 auto 28px'
                }}>
                    Connect your YouTube channel to get personalized optimization tips,
                    tag suggestions, and AI-powered insights based on your real video data.
                </p>

                {/* Benefits List */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    marginBottom: '32px',
                    textAlign: 'left',
                    padding: '0 20px'
                }}>
                    {[
                        { icon: 'fa-chart-line', text: 'Real-time performance analytics' },
                        { icon: 'fa-tags', text: 'AI tag optimization suggestions' },
                        { icon: 'fa-lightbulb', text: 'Personalized title improvement tips' },
                        { icon: 'fa-trophy', text: 'Competitor niche outlier insights' }
                    ].map((benefit, i) => (
                        <div key={i} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            color: '#374151',
                            fontSize: '14px'
                        }}>
                            <div style={{
                                width: '28px',
                                height: '28px',
                                background: '#f0fdf4',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#22c55e',
                                fontSize: '12px',
                                flexShrink: 0
                            }}>
                                <i className={`fa-solid ${benefit.icon}`}></i>
                            </div>
                            <span>{benefit.text}</span>
                        </div>
                    ))}
                </div>

                {/* CTA Button */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <GoogleAuthButton />
                </div>

                {/* Privacy Note */}
                <p style={{
                    fontSize: '12px',
                    color: '#9ca3af',
                    marginTop: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                }}>
                    <i className="fa-solid fa-lock"></i>
                    Read-only access. We never post on your behalf.
                </p>
            </div>
        );
    }

    return <SmartFeedContent data={data} userVideos={userVideos} />;
}
