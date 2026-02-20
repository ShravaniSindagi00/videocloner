'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import posthog from 'posthog-js';

const SHOW_CONTENT_IDEAS = false;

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
import OptimizeView from '@/components/optimize/OptimizeView';
import RevenueView from '@/components/revenue/RevenueView';
import ViralLabView from '@/components/create/ViralLabView';

import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { extractHandleFromUrl } from '@/lib/utils';
import useAuth from '@/hooks/useAuth';
import { deductTokens } from '@/lib/tokens/deductTokens';
import { TOKEN_COSTS } from '@/lib/tokens/costs';

export default function HomeClient() {
  const searchParams = useSearchParams();
  const DASHBOARD_VIEWS = [
    'dashboard',
    'trend-radar',
    'videos',
    'outliers',
    'channels',
    'daily-ideas',
    'keywords',
    'audit',
    'optimize',
    'transcripts',
    'audience-insights'
  ];

  const [currentView, setCurrentView] = useState('dashboard');
  const [creators, setCreators] = useState([]);
  const [pendingCreators, setPendingCreators] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedChannelForAnalytics, setSelectedChannelForAnalytics] =
    useState(null);

  const [showContentStudio, setShowContentStudio] = useState(false);
  const [showTemplateLibrary, setShowTemplateLibrary] = useState(false);
  const [initialContentIdea, setInitialContentIdea] = useState('');

  const [settings, setSettings] = useState({
    viralThreshold: 1.3,
    viralMinViews: 2000
  });

  const [loading, setLoading] = useState(false);

  const { user, loading: authLoading } = useAuth();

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
    let isMounted = true;
    const abortController = new AbortController();

    const fetchCreators = async (userId) => {
      if (!userId) return;

      try {
        const url = `/api/creators?userId=${userId}`;
        const res = await fetch(url, { signal: abortController.signal });

        if (!res.ok) {
          console.error('Failed to fetch creators');
          return;
        }

        const data = await res.json();

        if (!isMounted) return;

        const formattedCreators = (data || []).map((c) => ({
          id: c.id,
          name: c.name,
          platform: c.platform,
          subscriberCount: c.subscriber_count,
          avatar: c.avatar_url,
          description: c.description,
          // Sync status (same logic as video page)
          isSyncing: (!c.last_sync_completed_at && c.sync_status !== 'failed') || c.sync_in_progress
        }));

        setCreators(formattedCreators);

        // Restore pendingCreators for any creators still syncing
        // (in case user navigated away and came back)
        const stillSyncing = formattedCreators.filter(c => c.isSyncing);
        if (stillSyncing.length > 0) {
          setPendingCreators(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const newPending = stillSyncing.filter(c => !existingIds.has(c.id));
            return [...prev, ...newPending];
          });
        }

        // settings
        const savedSettings = Storage.get('sa_settings', {
          viralThreshold: 1.3,
          viralMinViews: 2000
        });
        setSettings(savedSettings);

        // fetch videos from old table (for now)
        await fetchVideosFromDB(formattedCreators);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error loading creators:', error);
        }
      }
    };

    const fetchVideosFromDB = async (creatorsList) => {
      try {
        const res = await fetch(`/api/video?userId=${user.id}`, {
          signal: abortController.signal
        });
        if (!res.ok) {
          console.error('Failed to fetch videos from database');
          return;
        }

        const dbVideos = await res.json();

        if (!isMounted) return;

        const formattedVideos = (dbVideos?.data || []).map((v) => ({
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
          channelTitle:
            creatorsList.find((c) => c.id === v.creator_id)?.name || '',
          stats: v.analysis_data?.stats || {},
          metrics: v.analysis_data?.metrics || {},
          outlier: v.analysis_data?.outlier || null,
          outlierDetails: v.analysis_data?.outlierDetails || {}
        }));

        setVideos(formattedVideos);
        Storage.set('sa_videos', formattedVideos);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error loading videos from database:', error);
        }
      }
    };

    if (!authLoading && user) fetchCreators(user.id);

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [user, authLoading]);

  // Handle cleanup of pending creators once sync is complete
  // + Refresh creators periodically to check sync status
  useEffect(() => {
    let isMounted = true;
    let abortController = new AbortController();

    if (pendingCreators.length > 0 && user?.id) {
      const refreshCreators = async () => {
        try {
          const res = await fetch(`/api/creators?userId=${user.id}`, {
            signal: abortController.signal
          });
          if (!res.ok) return;
          
          const data = await res.json();
          const formattedCreators = (data || []).map((c) => ({
            id: c.id,
            name: c.name,
            platform: c.platform,
            subscriberCount: c.subscriber_count,
            avatar: c.avatar_url,
            description: c.description,
            // Sync status (same logic as video page)
            isSyncing: (!c.last_sync_completed_at && c.sync_status !== 'failed') || c.sync_in_progress
          }));
          
          // Only update state if component is still mounted
          if (!isMounted) return;
          
          setCreators(formattedCreators);
          
          // Check if any pending creators are now done syncing
          setPendingCreators(prev => {
            const creatorMap = new Map(formattedCreators.map(c => [c.id, c]));
            return prev.filter(p => {
              // If it doesn't have a real ID yet, it's still resolving (placeholder state)
              if (!p.id || String(p.id).startsWith('temp-')) return true;

              const creator = creatorMap.get(p.id);
              
              // Keep in pending if:
              // 1. Not yet in creators list OR
              // 2. In list but still syncing (using same logic as video page)
              if (!creator) return true;
              
              // Remove from pending if sync is complete
              return creator.isSyncing;
            });
          });
        } catch (err) {
          // Ignore abort errors
          if (err.name !== 'AbortError') {
            console.error('Failed to refresh creators:', err);
          }
        }
      };
      
      // Initial refresh
      refreshCreators();
      
      // Poll every 3 seconds while there are pending creators
      const interval = setInterval(refreshCreators, 3000);
      
      return () => {
        isMounted = false;
        abortController.abort();
        clearInterval(interval);
      };
    }

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [pendingCreators.length, user?.id]);

  // ✅ UPDATED: Add channel (ONLY creators POST, backend triggers sync)
  const handleAddChannel = async (platform, query) => {
    const handle = extractHandleFromUrl(query);
    if (!handle) {
      alert('Invalid input. Please enter a valid username or URL.');
      return;
    }

    // Deduct tokens before proceeding
    const deduction = await deductTokens('ADD_CREATOR');
    if (!deduction.success) {
      if (deduction.required && deduction.available !== undefined) {
        alert(`Insufficient tokens. You need ${deduction.required} tokens but only have ${deduction.available}. Please purchase more credits.`);
      } else {
        alert(deduction.error || 'Failed to deduct tokens. Please try again.');
      }
      return;
    }

    setLoading(true);

    // 1. ADD INSTANT PLACEHOLDER for immediate visual feedback on channels page
    const placeholderPending = {
      id: `temp-${Date.now()}`,
      name: handle,
      platform: platform,
      avatar: null,
      handle: handle,
      isPlaceholder: true,
      addedAt: Date.now()
    };
    setPendingCreators(prev => [...prev, placeholderPending]);

    try {
      let creator = null;

      if (platform === 'youtube') {
        creator = await YouTube.resolveChannel(query);
      } else if (platform === 'instagram') {
        const profile = await Instagram.fetchProfile(query);
        creator = {
          id: profile.creatorId,
          name: profile.fullName || profile.username,
          subscriberCount: profile.followers || 0,
          avatar: profile.avatar || null,
          handle: profile.username,
          platform,
        };
      } else if (platform === 'tiktok') {
        const vids = await TikTok.fetchVideos(query);
        creator = {
          id: vids?.[0]?.creatorId,
          name: vids?.[0]?.channelTitle,
          subscriberCount: vids?.[0]?.authorFollowers || 0,
          avatar: vids?.[0]?.authorAvatar || vids?.[0]?.thumbnail,
          handle: vids?.[0]?.authorHandle,
          platform
        };
      }

      const resolvedCreatorId = creator?.id;
      if (!resolvedCreatorId) {
        // Cleanup placeholder if resolution failed
        setPendingCreators(prev => prev.filter(p => p.handle !== handle));
        throw new Error('No channel found / Creator ID missing');
      }

      // 2. UPDATE/REPLACE PLACEHOLDER with real creator data
      setPendingCreators(prev => {
        const oldPending = prev.find(p => p.handle === handle);
        const newPending = {
          id: resolvedCreatorId,
          name: creator.name || resolvedCreatorId,
          platform: creator.platform || platform,
          subscriberCount: creator.subscriberCount || 0,
          avatar: creator.avatar || null,
          handle: creator.handle || null,
          status: 'processing',
          addedAt: oldPending?.addedAt || Date.now()
        };
        const filtered = prev.filter(p => p.handle !== handle);
        if (filtered.some(p => p.id === resolvedCreatorId)) return filtered;
        return [...filtered, newPending];
      });

      // prevent duplicate add in UI
      if (creators.some((c) => c.id === resolvedCreatorId)) {
        setPendingCreators(prev => prev.filter(p => p.id !== resolvedCreatorId));
        alert('Channel already added!');
        return;
      }


      // ✅ only one backend call now
      const payload = {
        creator_id: resolvedCreatorId,
        platform: creator.platform || platform,
        name: creator.name || resolvedCreatorId,
        subscriber_count: creator.subscriberCount || 0,
        avatar_url: creator.avatar || null,
        handle: creator.handle || null,
        user_id: user?.id
      };

      const saveRes = await fetch('/api/creators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      console.log('[handleAddChannel] Response received:', {
        status: saveRes.status,
        statusText: saveRes.statusText,
        ok: saveRes.ok
      });

      let saveData = {};
      try {
        saveData = await saveRes.json();
      } catch (jsonError) {
        console.error('[handleAddChannel] Failed to parse JSON response:', jsonError);
        // Try to get text response for debugging
        const textResponse = await saveRes.text().catch(() => 'Unable to read response');
        console.error('[handleAddChannel] Response text:', textResponse);
        saveData = { error: `Server returned invalid JSON (${saveRes.status} ${saveRes.statusText})` };
      }

      if (!saveRes.ok) {
        console.error('[handleAddChannel] /api/creators failed:', {
          status: saveRes.status,
          statusText: saveRes.statusText,
          data: saveData
        });
        throw new Error(saveData?.error || `Failed to add creator (${saveRes.status} ${saveRes.statusText})`);
      }

      // track
      posthog.capture('channel_added', {
        channel_id: resolvedCreatorId,
        channel_name: creator.name,
        platform: creator.platform,
        subscriber_count: creator.subscriberCount
      });


      // ✅ Refresh creators from DB (source of truth)
      const res = await fetch(`/api/creators?userId=${user.id}`);
      const list = await res.json();

      const formattedCreators = (list || []).map((c) => ({
        id: c.id,
        name: c.name,
        platform: c.platform,
        subscriberCount: c.subscriber_count,
        avatar: c.avatar_url,
        description: c.description,
        // Sync status (same logic as video page)
        isSyncing: (!c.last_sync_completed_at && c.sync_status !== 'failed') || c.sync_in_progress
      }));

      setCreators(formattedCreators);

      setCurrentView('channels');
    } catch (e) {
      console.error(e);
      // Clean up pending on failure
      const handle = extractHandleFromUrl(query);
      setPendingCreators(prev => prev.filter(p => p.id !== query && p.handle !== handle));
      alert('Error adding channel: ' + e.message);
    } finally {
      setLoading(false);
      // Removal from pendingCreators is now handled by useEffect above
    }
  };

  // ✅ UPDATED: Remove channel (unsubscribe using user_creators)
  const handleRemoveChannel = async (channelId) => {
    if (!confirm('Are you sure you want to remove this channel?')) return;

    const removedChannel = creators.find((c) => c.id === channelId);

    try {
      // ✅ unsubscribe mapping only
      const res = await fetch(`/api/creators?id=${channelId}&userId=${user.id}`, {
        method: 'DELETE'
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data?.error || 'Failed to remove creator');

      posthog.capture('channel_removed', {
        channel_id: channelId,
        channel_name: removedChannel?.name,
        platform: removedChannel?.platform
      });

      // refresh creators from DB
      const creatorsRes = await fetch(`/api/creators?userId=${user.id}`);
      const list = await creatorsRes.json();

      const formattedCreators = (list || []).map((c) => ({
        id: c.id,
        name: c.name,
        platform: c.platform,
        subscriberCount: c.subscriber_count,
        avatar: c.avatar_url,
        description: c.description,
        // Sync status (same logic as video page)
        isSyncing: (!c.last_sync_completed_at && c.sync_status !== 'failed') || c.sync_in_progress
      }));

      setCreators(formattedCreators);

      // keep old behavior for videos UI (until feed switch)
      const updatedVideos = videos.filter((v) => v.creatorId !== channelId);
      setVideos(updatedVideos);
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
            pendingCreators={pendingCreators}
            onAddChannel={() => setCurrentView('add-channel')}
            onRemoveChannel={handleRemoveChannel}
          />
        );

      case 'add-channel':
        return (
          <AddChannelView
            onAddChannel={handleAddChannel}
            onBack={() => setCurrentView('channels')}
            isAdding={loading}
          />
        );

      case 'videos':
        if (typeof window !== 'undefined') window.location.href = '/video';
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

    const original = videos.map((v) => {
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

  useEffect(() => {
    const interval = setInterval(() => {
      const saved = Storage.get('sa_settings', settings);
      if (
        saved.viralThreshold !== settings.viralThreshold ||
        saved.viralMinViews !== settings.viralMinViews
      ) {
        setSettings(saved);

        const original = videos.map((v) => {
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

      <ContentStudioModal
        isOpen={showContentStudio}
        onClose={() => {
          setShowContentStudio(false);
          setInitialContentIdea('');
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

      {SHOW_CONTENT_IDEAS && currentView === 'dashboard' && (
        <div
          style={{
            position: 'fixed',
            bottom: '80px',
            right: '20px',
            width: '400px',
            zIndex: 50
          }}
        >
          <ContentIdeaWidget niche="social media" />
        </div>
      )}
    </Layout>
  );
}
