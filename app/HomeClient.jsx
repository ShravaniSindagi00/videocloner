'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import posthog from 'posthog-js';

import Layout from '@/components/Layout';
import Dashboard from '@/components/Dashboard';
import Channels from '@/components/Channels';
import Videos from '@/components/Videos';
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

    const [filters, setFilters] = useState({
        search: '',
        sort: 'date',
        outliersOnly: false,
        platform: null
    });

    const [settings, setSettings] = useState({
        viralThreshold: 3.0,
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

    /* Initial load */
    useEffect(() => {
        const fetchCreators = async () => {
            try {
                const res = await fetch('/api/creators');
                if (res.ok) {
                    const data = await res.json();
                    // Transform API data to match internal structure if needed
                    // API: { id, name, platform, subscriber_count, avatar_url, ... }
                    // Internal: { id, name, platform, subscriberCount, avatar, ... }
                    const formattedCreators = data.map(c => ({
                        id: c.id,
                        name: c.name,
                        platform: c.platform,
                        subscriberCount: c.subscriber_count,
                        avatar: c.avatar_url,
                        description: c.description // Preserve valid fields
                    }));

                    setCreators(formattedCreators);

                    // Check for video refresh need
                    const savedVideos = Storage.get('sa_videos', []);
                    const savedSettings = Storage.get('sa_settings', {
                        viralThreshold: 3.0,
                        viralMinViews: 2000
                    });

                    setVideos(savedVideos);
                    setSettings(savedSettings);

                    if (formattedCreators.length > 0 && savedVideos.length === 0) {
                        refreshAllData(formattedCreators, savedSettings);
                    }
                } else {
                    console.error('Failed to fetch creators');
                }
            } catch (error) {
                console.error('Error loading creators:', error);
            }
        };

        fetchCreators();
    }, []);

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
                newVideos = await Instagram.fetchVideos(query);
            }

            if (platform === 'tiktok') {
                newVideos = await TikTok.fetchVideos(query);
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

            // Save to DB
            const saveRes = await fetch('/api/creators', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    creator_id: creator.id,
                    platform: creator.platform,
                    name: creator.name,
                    subscriber_count: creator.subscriberCount,
                    avatar_url: creator.avatar
                })
            });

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
                Storage.set('sa_videos', analyzed);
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

    const getFilteredVideos = () => {
        let vids = [...videos];

        // 1. Search
        if (filters.search) {
            const q = filters.search.toLowerCase();
            vids = vids.filter(v => v.title.toLowerCase().includes(q));
        }

        // 2. Platform
        if (filters.platform) {
            vids = vids.filter(v => v.platform === filters.platform);
        }

        // 3. Outliers (Multiplier)
        if (filters.outliersOnly) {
            // Handle boolean toggle or numeric threshold
            const threshold = typeof filters.outliersOnly === 'number' ? filters.outliersOnly : 1.0;
            vids = vids.filter(v => parseFloat(v.metrics.multiplier) > threshold);
        }

        // 4. Genre (Smart Classification)
        if (filters.genre && filters.genre !== 'All') {
            const creatorMap = new Map(creators.map(c => [c.id, c]));
            vids = vids.filter(v => {
                const creator = creatorMap.get(v.creatorId);
                if (!creator) return false;
                const genre = determineGenre(creator.name, creator.description);
                return genre === filters.genre;
            });
        }

        // 5. Channel (Specific Creator)
        if (filters.channel) {
            vids = vids.filter(v => v.creatorId === filters.channel);
        }

        // 6. Date Range
        if (filters.dateRange && filters.dateRange !== 'All') {
            const now = new Date();
            const ranges = {
                '24h': 24 * 60 * 60 * 1000,
                '7d': 7 * 24 * 60 * 60 * 1000,
                '30d': 30 * 24 * 60 * 60 * 1000,
                '3m': 90 * 24 * 60 * 60 * 1000
            };
            const ms = ranges[filters.dateRange];
            if (ms) {
                const cutoff = new Date(now.getTime() - ms);
                vids = vids.filter(v => new Date(v.publishedAt) >= cutoff);
            }
        }

        // 7. Sort
        if (filters.sort === 'views') {
            vids.sort((a, b) => b.views - a.views);
        } else if (filters.sort === 'engagement') {
            vids.sort((a, b) => b.metrics.engagement - a.metrics.engagement);
        } else {
            // Default: Most Recent
            vids.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
        }

        return vids;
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
                return (
                    <Videos
                        videos={getFilteredVideos()}
                        creators={creators} // Passing creators for filter dropdown
                        filters={filters}
                        onFilterChange={setFilters}
                    />
                );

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