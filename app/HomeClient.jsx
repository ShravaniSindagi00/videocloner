'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import posthog from 'posthog-js';

import Layout from '@/components/Layout';
import Dashboard from '@/components/Dashboard';
import Channels from '@/components/Channels';
import Outliers from '@/components/Outliers';
import AddChannelView from '@/components/AddChannelView';
import ContentStudioModal from '@/components/ContentStudioModal';
import TemplateLibraryModal from '@/components/TemplateLibraryModal';
import ContentIdeaWidget from '@/components/ContentIdeaWidget';
import MySocialView from '@/components/social/MySocialView';
import TrendRadar from '@/components/TrendRadar';
import DailyIdeasView from '@/components/DailyIdeasView';
import KeywordResearchView from '@/components/keywords/KeywordResearchView';
import ChannelAuditView from '@/components/audit/ChannelAuditView';
import SmartFeedView from '@/components/feed/SmartFeedView';
import OptimizeView from '@/components/optimize/OptimizeView';
import RevenueView from '@/components/revenue/RevenueView';
import ViralLabView from '@/components/create/ViralLabView';

import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { extractHandleFromUrl, determineGenre } from '@/lib/utils';
import useAuth from '@/hooks/useAuth';


export default function HomeClient() {
    const searchParams = useSearchParams();
    const DASHBOARD_VIEWS = ['dashboard', 'trend-radar', 'videos', 'outliers', 'channels', 'daily-ideas', 'keywords', 'audit', 'optimize', 'transcripts', 'audience-insights']; // Added DASHBOARD_VIEWS
    const [currentView, setCurrentView] = useState('dashboard');

    const [creators, setCreators] = useState([]);
    const [videos, setVideos] = useState([]);
    const [selectedChannelForAnalytics, setSelectedChannelForAnalytics] = useState(null);

    // New feature modals
    const [showContentStudio, setShowContentStudio] = useState(false);
    const [showTemplateLibrary, setShowTemplateLibrary] = useState(false);
    const [initialContentIdea, setInitialContentIdea] = useState('');

    const [settings, setSettings] = useState({
        viralThreshold: 1.3, // Optimized for high-median channels
        viralMinViews: 2000
    });

    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');


    /* Sync view from URL */
    useEffect(() => {
        const view = searchParams.get('view');
        if (view) setCurrentView(view);

        const source = searchParams.get('source');
        if (source) {
            setInitialContentIdea(decodeURIComponent(source));
            setShowContentStudio(true);
        }
    }, [searchParams]);

    const { user, loading: authLoading } = useAuth();

    /* Initial load */
    useEffect(() => {
        const fetchCreators = async (userId) => {
            if (!userId) return;
            try {
                const url = `/api/creators?userId=${userId}`;
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    const formattedCreators = data.map(c => ({
                        id: c.id,
                        name: c.name,
                        platform: c.platform,
                        subscriberCount: c.subscriber_count,
                        avatar: c.avatar_url,
                        description: c.description
                    }));

                    setCreators(formattedCreators);

                    // Load settings from localStorage
                    const savedSettings = Storage.get('sa_settings', {
                        viralThreshold: 1.3,
                        viralMinViews: 2000
                    });
                    setSettings(savedSettings);

                    // Fetch videos from database
                    fetchVideosFromDB(formattedCreators);
                } else {
                    console.error('Failed to fetch creators');
                }
            } catch (error) {
                console.error('Error loading creators:', error);
            }
        };

        const fetchVideosFromDB = async (creatorsList) => {
            try {
                const res = await fetch('/api/video');
                if (res.ok) {
                    const dbVideos = await res.json();
                    const followedCreatorIds = new Set(creatorsList.map(c => c.id));
                    
                    // Map database videos to frontend format AND filter by user's channels
                    const formattedVideos = dbVideos
                        .filter(v => followedCreatorIds.has(v.creator_id)) // FILTER: Only user's channels
                        .map(v => ({
                            id: v.id,
                            title: v.title,
                            description: v.description,
                            thumbnail: v.thumbnail_url,
                            views: v.views,
                            likes: v.likes,
                            comments: v.comments,
                            publishedAt: v.published_at,
                            creatorId: v.creator_id,
                            platform: v.platform,
                            channelTitle: creatorsList.find(c => c.id === v.creator_id)?.name || '',
                            // Extract outlier data from analysis_data JSONB field
                            stats: v.analysis_data?.stats || {},
                            metrics: v.analysis_data?.metrics || {},
                            outlier: v.analysis_data?.outlier || null,
                            outlierDetails: v.analysis_data?.outlierDetails || {}
                        }));

                    setVideos(formattedVideos);
                    Storage.set('sa_videos', formattedVideos);
                } else {
                    console.error('Failed to fetch videos from database');
                }
            } catch (error) {
                console.error('Error loading videos from database:', error);
            }
        };

        if (!authLoading && user) {
            fetchCreators(user.id);
        }
    }, [user, authLoading]);

    const refreshAllData = async (creatorsList = creators, settingsData = settings) => {
        let allVideos = [];

        for (const creator of creatorsList) {
            try {
                const vids = await YouTube.fetchVideos(creator.id);
                allVideos = [...allVideos, ...vids];
            } catch (e) {
                console.error(`Failed to fetch videos for ${creator.name}`, e);
            }
        }

        if (allVideos.length > 0) {
            const analyzed = Analytics.analyze(
                allVideos,
                settingsData.viralThreshold,
                settingsData.viralMinViews,
                creatorsList
            );
            setVideos(analyzed);
            Storage.set('sa_videos', analyzed);
        }
    };

    const handleAddChannel = async (platform, query) => {
        const handle = extractHandleFromUrl(query);
        if (!handle) {
            alert('Invalid input. Please enter a valid username or URL.');
            return;
        }

        setLoading(true);
        setLoadingMessage(`Searching for ${handle} on ${platform}...`);

        try {
            let newVideos = [];
            let creator = null;

            if (platform === 'youtube') {
                creator = await YouTube.resolveChannel(query);
                if (!creators.find(c => c.id === creator.id)) {
                    newVideos = await YouTube.fetchVideos(creator.id);
                }
            }

            if (platform === 'instagram') {
                newVideos = await Instagram.fetchVideos(handle);
            }

            if (platform === 'tiktok') {
                newVideos = await TikTok.fetchVideos(handle);
            }

            if (!creator && newVideos.length > 0) {
                creator = {
                    id: newVideos[0].creatorId,
                    name: newVideos[0].channelTitle,
                    subscriberCount: newVideos[0].authorFollowers || 0,
                    avatar: newVideos[0].authorAvatar || newVideos[0].thumbnail,
                    platform
                };
            }

            if (!creator) throw new Error('No channel found');

            if (creators.find(c => c.id === creator.id)) {
                alert('Channel already added!');
                return;
            }

            // Save to DB - Check if creator exists first
            const existingRes = await fetch(`/api/creators?id=${creator.id}`);
            const existingData = await existingRes.json();
            const existingCreator = existingData.length > 0 ? existingData[0] : null;

            let saveRes;
            if (existingCreator) {
                // If creator exists, just update the users array if current user isn't in it
                const currentUsers = existingCreator.users || [];
                if (user && !currentUsers.includes(user.id)) {
                    saveRes = await fetch('/api/creators', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            id: creator.id,
                            users: [...currentUsers, user.id]
                        })
                    });
                } else {
                    // Already in users list or no user logged in, consider it "saved"
                    saveRes = { ok: true };
                }
            } else {
                // Create new record
                saveRes = await fetch('/api/creators', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        creator_id: creator.id,
                        platform: creator.platform,
                        name: creator.name,
                        subscriber_count: creator.subscriberCount,
                        avatar_url: creator.avatar,
                        users: user ? [user.id] : []
                    })
                });
            }

            if (!saveRes.ok) throw new Error('Failed to save creator to database');

            // Track channel added event
            posthog.capture('channel_added', {
                channel_id: creator.id,
                channel_name: creator.name,
                platform: creator.platform,
                subscriber_count: creator.subscriberCount,
            });

            const updatedCreators = [...creators, creator];
            setCreators(updatedCreators);
            // Storage.set('sa_creators', updatedCreators); // Removed LocalStorage

            if (newVideos.length > 0) {
                const originalVideos = videos.map(v => {
                    const { stats, metrics, outlier, ...o } = v;
                    return o;
                });

                const analyzed = Analytics.analyze(
                    [...originalVideos, ...newVideos],
                    settings.viralThreshold,
                    settings.viralMinViews,
                    updatedCreators
                );

                setVideos(analyzed);

                // Save new channel videos to DB
                // Filter to only save videos from the newly added creator to avoid mass updates
                const videosToSave = analyzed.filter(v => v.creatorId === creator.id);

                await Promise.all(videosToSave.map(async (video) => {
                    try {
                        await fetch('/api/video', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                id: video.id,
                                creator_id: video.creatorId,
                                title: video.title,
                                description: video.description,
                                platform: video.platform || platform,
                                published_at: video.publishedAt,
                                thumbnail_url: video.thumbnail,
                                views: video.views,
                                likes: video.likes,
                                comments: video.comments,
                                analysis_data: {
                                    stats: video.stats,
                                    metrics: video.metrics,
                                    outlier: video.outlier
                                }
                            })
                        });
                    } catch (err) {
                        console.error('Failed to save video to DB:', video.id, err);
                    }
                }));
            }

            setCurrentView('channels');
        } catch (e) {
            alert('Error adding channel: ' + e.message);
        } finally {
            setLoading(false);
            setLoadingMessage('');
        }
    };

    const handleRemoveChannel = async (channelId) => {
        if (!confirm('Are you sure you want to remove this channel?')) return;

        // Get channel info before removal for tracking
        const removedChannel = creators.find(c => c.id === channelId);

        try {
            const res = await fetch(`/api/creators?id=${channelId}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete creator');

            // Track channel removed event
            posthog.capture('channel_removed', {
                channel_id: channelId,
                channel_name: removedChannel?.name,
                platform: removedChannel?.platform,
            });

            const updatedCreators = creators.filter(c => c.id !== channelId);
            const updatedVideos = videos.filter(v => v.creatorId !== channelId);

            setCreators(updatedCreators);
            setVideos(updatedVideos);

            // Storage.set('sa_creators', updatedCreators); // Removed LocalStorage
            Storage.set('sa_videos', updatedVideos);
        } catch (e) {
            alert('Error removing channel: ' + e.message);
        }
    };



    const renderView = () => {
        switch (currentView) {
            case 'dashboard':
                return (
                    <Dashboard
                        onNavigate={setCurrentView}
                        onOpenContentStudio={() => setShowContentStudio(true)}
                        onOpenTemplateLibrary={() => setShowTemplateLibrary(true)}
                    />
                );

            case 'channels':
                return (
                    <Channels
                        creators={creators}
                        onAddChannel={() => setCurrentView('add-channel')}
                        onRemoveChannel={handleRemoveChannel}
                    />
                );

            case 'add-channel':
                return (
                    <AddChannelView
                        onAddChannel={handleAddChannel}
                        onBack={() => setCurrentView('channels')}
                    />
                );

            case 'videos':
                // Redirecting to new video page
                if (typeof window !== 'undefined') {
                    window.location.href = '/video';
                }
                return null;

            case 'my-social':
                return <MySocialView />;

            case 'outliers':
                return (
                    <Outliers
                        videos={videos}
                        creators={creators}
                        selectedChannel={selectedChannelForAnalytics}
                        onChannelChange={setSelectedChannelForAnalytics}
                        settings={settings}
                        onUpdateSettings={updateSettings}
                    />
                );

            case 'trend-radar':
                return <TrendRadar />;

            case 'daily-ideas':
                return <DailyIdeasView videos={videos} creators={creators} />;

            case 'keywords':
                return <KeywordResearchView />;

            case 'audit':
                return <ChannelAuditView initialTab={searchParams.get('tab') || 'overview'} />;

            case 'audience-insights':
                return <ChannelAuditView initialTab="audience" />;

            case 'optimize':
                return <OptimizeView />;

            case 'revenue':
                return <RevenueView />;

            case 'create':
                return <ViralLabView />;

            default:
                return (
                    <Dashboard
                        onNavigate={setCurrentView}
                        onOpenContentStudio={() => setShowContentStudio(true)}
                        onOpenTemplateLibrary={() => setShowTemplateLibrary(true)}
                    />
                );
        }
    };

    const updateSettings = (newSettings) => {
        const merged = { ...settings, ...newSettings };
        setSettings(merged);
        Storage.set('sa_settings', merged);

        // Trigger re-analysis immediately
        const original = videos.map(v => {
            const { stats, metrics, outlier, ...o } = v;
            return o;
        });

        const analyzed = Analytics.analyze(
            original,
            merged.viralThreshold,
            merged.viralMinViews,
            creators
        );

        setVideos(analyzed);
        Storage.set('sa_videos', analyzed);
    };

    /* Settings watcher - Keep as backup for cross-tab sync but relying on direct update mainly */
    useEffect(() => {
        const interval = setInterval(() => {
            const saved = Storage.get('sa_settings', settings);
            if (
                saved.viralThreshold !== settings.viralThreshold ||
                saved.viralMinViews !== settings.viralMinViews
            ) {
                setSettings(saved);

                const original = videos.map(v => {
                    const { stats, metrics, outlier, ...o } = v;
                    return o;
                });

                const analyzed = Analytics.analyze(
                    original,
                    saved.viralThreshold,
                    saved.viralMinViews,
                    creators
                );

                setVideos(analyzed);
                Storage.set('sa_videos', analyzed);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [videos, settings]);

    return (
        <Layout currentView={currentView} onNavigate={setCurrentView}>
            <div className="view-container">
                {renderView()}
            </div>

            {/* New Feature Modals */}
            <ContentStudioModal
                isOpen={showContentStudio}
                onClose={() => {
                    setShowContentStudio(false);
                    setInitialContentIdea(''); // Reset handling
                    // Remove param from URL without reload
                    const url = new URL(window.location.href);
                    url.searchParams.delete('source');
                    window.history.replaceState({}, '', url);
                }}
                initialIdea={initialContentIdea}
            />

            <TemplateLibraryModal
                isOpen={showTemplateLibrary}
                onClose={() => setShowTemplateLibrary(false)}
            />

            {/* Content Idea Widget (only on dashboard) */}
            {currentView === 'dashboard' && (
                <div style={{
                    position: 'fixed',
                    bottom: '80px',
                    right: '20px',
                    width: '400px',
                    zIndex: 50
                }}>
                    <ContentIdeaWidget niche="social media" />
                </div>
            )}
        </Layout>
    );
}