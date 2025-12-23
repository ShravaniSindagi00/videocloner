'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import Dashboard from '@/components/Dashboard';
import Channels from '@/components/Channels';
import Videos from '@/components/Videos';
import Outliers from '@/components/Outliers';

import AddChannelView from '@/components/AddChannelView';
import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { formatNumber, extractHandleFromUrl } from '@/lib/utils';

export default function Home() {
  const searchParams = useSearchParams();
  const [currentView, setCurrentView] = useState('dashboard');

  useEffect(() => {
    const view = searchParams.get('view');
    if (view) {
      setCurrentView(view);
    }
  }, [searchParams]);
  const [creators, setCreators] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedChannelForAnalytics, setSelectedChannelForAnalytics] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    sort: 'date',
    outliersOnly: false,
    platform: null
  });
  const [settings, setSettings] = useState({ viralThreshold: 3.0, viralMinViews: 2000 });
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  useEffect(() => {
    // Load from localStorage
    const savedCreators = Storage.get('sa_creators', []);
    const savedVideos = Storage.get('sa_videos', []);
    const savedSettings = Storage.get('sa_settings', { viralThreshold: 3.0, viralMinViews: 2000 });

    setCreators(savedCreators);
    setVideos(savedVideos);
    setSettings(savedSettings);

    // If we have creators but no videos, fetch them
    if (savedCreators.length > 0 && savedVideos.length === 0) {
      refreshAllData(savedCreators, savedSettings);
    }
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
        settingsData.viralMinViews
      );
      setVideos(analyzed);
      Storage.set('sa_videos', analyzed);
    }
  };

  const handleAddChannel = async (platform, query) => {
    // Extract handle if user pasted a URL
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
      } else if (platform === 'instagram') {
        newVideos = await Instagram.fetchVideos(query);
        if (newVideos.length > 0) {
          creator = {
            id: newVideos[0].creatorId,
            name: newVideos[0].channelTitle,
            subscriberCount: newVideos[0].authorFollowers || 0,
            avatar: newVideos[0].authorAvatar || newVideos[0].thumbnail,
            platform: 'instagram'
          };
        } else {
          throw new Error('No videos found for this user');
        }
      } else if (platform === 'tiktok') {
        newVideos = await TikTok.fetchVideos(query);
        if (newVideos.length > 0) {
          creator = {
            id: newVideos[0].creatorId,
            name: newVideos[0].channelTitle,
            subscriberCount: newVideos[0].authorFollowers || 0,
            avatar: newVideos[0].authorAvatar || newVideos[0].thumbnail,
            platform: 'tiktok'
          };
        } else {
          throw new Error('No videos found for this user');
        }
      }

      if (creator) {
        if (!creators.find(c => c.id === creator.id)) {
          const updatedCreators = [...creators, creator];
          setCreators(updatedCreators);
          Storage.set('sa_creators', updatedCreators);

          if (newVideos.length > 0) {
            const analyzed = Analytics.analyze(
              [...videos.map(v => {
                const { stats, metrics, outlier, ...original } = v;
                return original;
              }), ...newVideos],
              settings.viralThreshold,
              settings.viralMinViews
            );
            setVideos(analyzed);
            Storage.set('sa_videos', analyzed);
          }

          setCurrentView('channels');
        } else {
          alert("Channel already added!");
        }
      }
    } catch (e) {
      alert("Error adding channel: " + e.message);
    }
  };

  /* Removed handleVideoClick as we use Link now */

  const handleRemoveChannel = (channelId) => {
    if (confirm('Are you sure you want to remove this channel?')) {
      const updatedCreators = creators.filter(c => c.id !== channelId);
      setCreators(updatedCreators);
      Storage.set('sa_creators', updatedCreators);

      const updatedVideos = videos.filter(v => v.creatorId !== channelId);
      setVideos(updatedVideos);
      Storage.set('sa_videos', updatedVideos);
    }
  };

  // Deprecated direct load functions can remain as fallback or be removed.
  // The 'handleAddChannel' now handles these flows via the new view.

  const getFilteredVideos = () => {
    let vids = [...videos];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      vids = vids.filter(v => v.title.toLowerCase().includes(q));
    }

    if (filters.platform) {
      vids = vids.filter(v => v.platform === filters.platform);
    }

    if (filters.outliersOnly) {
      vids = vids.filter(v => parseFloat(v.metrics.multiplier) > 1.0);
    }

    if (filters.sort === 'views') {
      vids.sort((a, b) => b.views - a.views);
    } else if (filters.sort === 'engagement') {
      vids.sort((a, b) => b.metrics.engagement - a.metrics.engagement);
    } else {
      vids.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    }

    return vids;
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentView} />;
      case 'channels':
        return <Channels creators={creators} onAddChannel={() => setCurrentView('add-channel')} onRemoveChannel={handleRemoveChannel} />;
      case 'add-channel':
        return <AddChannelView onAddChannel={handleAddChannel} onBack={() => setCurrentView('channels')} />;
      case 'videos':
        return (
          <Videos
            videos={getFilteredVideos()}
            filters={filters}
            onFilterChange={setFilters}
          />
        );
      case 'outliers':
        return (
          <Outliers
            videos={videos}
            creators={creators}
            selectedChannel={selectedChannelForAnalytics}
            onChannelChange={setSelectedChannelForAnalytics}
          />
        );
      default:
        return <Dashboard onNavigate={setCurrentView} />;
    }
  };

  // Listen for settings changes and re-analyze
  useEffect(() => {
    const handleStorageChange = () => {
      const savedSettings = Storage.get('sa_settings', { viralThreshold: 3.0, viralMinViews: 2000 });
      const oldThreshold = settings.viralThreshold;
      const oldMinViews = settings.viralMinViews;

      setSettings(savedSettings);

      // Re-analyze if settings actually changed
      if (videos.length > 0 &&
        (oldThreshold !== savedSettings.viralThreshold || oldMinViews !== savedSettings.viralMinViews)) {
        const originalVideos = videos.map(v => {
          const { stats, metrics, outlier, ...original } = v;
          return original;
        });

        const analyzed = Analytics.analyze(
          originalVideos,
          savedSettings.viralThreshold,
          savedSettings.viralMinViews
        );
        setVideos(analyzed);
        Storage.set('sa_videos', analyzed);
      }
    };

    // Check for settings changes periodically
    const interval = setInterval(handleStorageChange, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [videos, settings]);

  return (
    <Layout currentView={currentView} onNavigate={setCurrentView}>
      <div className="view-container">
        {renderView()}
      </div>
    </Layout>
  );
}
