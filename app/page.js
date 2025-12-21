'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import Dashboard from '@/components/Dashboard';
import Channels from '@/components/Channels';
import Videos from '@/components/Videos';
import Outliers from '@/components/Outliers';
import VideoDetailModal from '@/components/VideoDetailModal';
import AddChannelModal from '@/components/AddChannelModal';
import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';

export default function Home() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [creators, setCreators] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showAddChannelModal, setShowAddChannelModal] = useState(false);
  const [selectedChannelForAnalytics, setSelectedChannelForAnalytics] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    sort: 'date',
    outliersOnly: false
  });
  const [settings, setSettings] = useState({ viralThreshold: 3.0, viralMinViews: 2000 });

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

  const handleAddChannel = async (query) => {
    try {
      const creator = await YouTube.resolveChannel(query);
      
      if (!creators.find(c => c.id === creator.id)) {
        const updatedCreators = [...creators, creator];
        setCreators(updatedCreators);
        Storage.set('sa_creators', updatedCreators);
        await refreshAllData(updatedCreators, settings);
        setCurrentView('channels');
      } else {
        alert("Channel already added!");
      }
    } catch (e) {
      alert("Error finding channel: " + e.message);
      throw e; // Re-throw so modal can handle it
    }
  };

  const handleVideoClick = (videoId) => {
    const video = videos.find(v => v.id === videoId);
    if (video) {
      setSelectedVideo(video);
      setShowVideoModal(true);
    }
  };

  const handleLoadInstagram = async () => {
    const username = prompt('Enter Instagram username (without @):');
    if (!username || !username.trim()) {
      return;
    }

    try {
      const instagramVideos = await Instagram.fetchVideos(username.trim());
      if (instagramVideos.length > 0) {
        // Analyze the new Instagram videos
        const analyzed = Analytics.analyze(
          [...videos.map(v => {
            const { stats, metrics, outlier, ...original } = v;
            return original;
          }), ...instagramVideos],
          settings.viralThreshold,
          settings.viralMinViews
        );
        setVideos(analyzed);
        Storage.set('sa_videos', analyzed);
      } else {
        alert('No videos found for this Instagram username.');
      }
    } catch (error) {
      alert('Error loading Instagram videos: ' + error.message);
    }
  };

  const handleLoadTikTok = async () => {
    const username = prompt('Enter TikTok username (without @):');
    if (!username || !username.trim()) {
      return;
    }

    try {
      const tiktokVideos = await TikTok.fetchVideos(username.trim());
      if (tiktokVideos.length > 0) {
        // Analyze the new TikTok videos
        const analyzed = Analytics.analyze(
          [...videos.map(v => {
            const { stats, metrics, outlier, ...original } = v;
            return original;
          }), ...tiktokVideos],
          settings.viralThreshold,
          settings.viralMinViews
        );
        setVideos(analyzed);
        Storage.set('sa_videos', analyzed);
      } else {
        alert('No videos found for this TikTok username.');
      }
    } catch (error) {
      alert('Error loading TikTok videos: ' + error.message);
    }
  };

  const getFilteredVideos = () => {
    let vids = [...videos];
    
    if (filters.search) {
      const q = filters.search.toLowerCase();
      vids = vids.filter(v => v.title.toLowerCase().includes(q));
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
        return <Channels creators={creators} onAddChannel={() => setShowAddChannelModal(true)} />;
      case 'videos':
        return (
          <Videos 
            videos={getFilteredVideos()} 
            onVideoClick={handleVideoClick}
            filters={filters}
            onFilterChange={setFilters}
            onLoadTikTok={handleLoadTikTok}
            onLoadInstagram={handleLoadInstagram}
          />
        );
      case 'outliers':
        return (
          <Outliers 
            videos={videos}
            creators={creators}
            selectedChannel={selectedChannelForAnalytics}
            onChannelChange={setSelectedChannelForAnalytics}
            onVideoClick={handleVideoClick}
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
      <VideoDetailModal
        video={selectedVideo}
        creators={creators}
        isOpen={showVideoModal}
        onClose={() => {
          setShowVideoModal(false);
          setSelectedVideo(null);
        }}
      />
      <AddChannelModal
        isOpen={showAddChannelModal}
        onClose={() => setShowAddChannelModal(false)}
        onAdd={handleAddChannel}
      />
    </Layout>
  );
}
