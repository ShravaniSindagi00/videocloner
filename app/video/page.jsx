'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import VideoCard from '@/components/VideoCard';
import { Storage } from '@/lib/storage';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { Analytics } from '@/lib/analytics';
import { determineGenre } from '@/lib/utils';
import posthog from 'posthog-js';
import useAuth from '@/hooks/useAuth';
import { VideoGridSkeleton } from '@/components/VideoGridSkeleton';


function VideosContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const [videos, setVideos] = useState([]);
    const [creators, setCreators] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [activeDropdown, setActiveDropdown] = useState(null);

    // Initial Filters State extracted from URL
    const [filters, setFilters] = useState({
        search: searchParams.get('search') || '',
        sort: searchParams.get('sort') || 'date',
        outliersOnly: searchParams.get('outliersOnly') === 'true'
            ? true
            : (searchParams.get('outliersOnly') ? parseFloat(searchParams.get('outliersOnly')) : false),
        platform: searchParams.get('platform') || null,
        genre: searchParams.get('genre') || null,
        channel: searchParams.get('channel') || null,
        dateRange: searchParams.get('dateRange') || null,
        sortDirection: searchParams.get('sortDirection') || 'desc'
    });

    const [settings, setSettings] = useState({
        viralThreshold: 3.0,
        viralMinViews: 2000
    });

    const GENRES = ['All', 'Tech', 'Food', 'Lifestyle', 'Gaming'];
    const DATE_RANGES = [
        { label: 'All time', value: 'All' },
        { label: 'Last 24 hours', value: '24h' },
        { label: 'Last 7 days', value: '7d' },
        { label: 'Last 30 days', value: '30d' },
        { label: 'Last 3 months', value: '3m' },
    ];
    const OUTLIER_OPTIONS = [
        { label: 'All Videos', value: false },
        { label: '🟢 Organic Viral', value: 'viral' },
        { label: '🟡 Boosted', value: 'boosted' },
        { label: '🟠 Engagement Bait', value: 'engagement_bait' },
    ];
    const SAVED_FILTERS = [
        { id: 'viral', label: 'Viral Candidates' },
        { id: 'underrated', label: 'Underrated Gems' },
        { id: 'recent-hits', label: 'Recent Hits (7d)' }
    ];
    const WATCHLISTS = [
        { id: 'favorites', label: 'Favorites' },
        { id: 'competitors', label: 'Direct Competitors' },
        { id: 'inspiration', label: 'Inspiration' }
    ];

    const { user, loading: authLoading } = useAuth();


    // Initialize Data
    useEffect(() => {
        const loadData = async (userId) => {
            if (!userId) return;
            try {
                // Load Settings
                const savedSettings = Storage.get('sa_settings', {
                    viralThreshold: 3.0,
                    viralMinViews: 2000
                });
                setSettings(savedSettings);

                // Load Creators
                const res = await fetch(`/api/creators?userId=${userId}`);
                let filteredCreators = [];
                if (res.ok) {
                    const data = await res.json();
                    filteredCreators = data.map(c => ({
                        id: c.id,
                        name: c.name,
                        platform: c.platform,
                        subscriberCount: c.subscriber_count,
                        avatar: c.avatar_url,
                        description: c.description
                    }));
                    setCreators(filteredCreators);
                }

                // Load Videos
                const videoRes = await fetch('/api/video');
                let savedVideos = [];
                if (videoRes.ok) {
                    const videoData = await videoRes.json();
                    const followedCreatorIds = new Set(filteredCreators.map(c => c.id));

                    savedVideos = videoData
                        .filter(v => followedCreatorIds.has(v.creator_id)) // FILTER: Only user's channels
                        .map(v => ({
                            id: v.id,
                            creatorId: v.creator_id,
                            title: v.title,
                            description: v.description,
                            platform: v.platform,
                            publishedAt: v.published_at,
                            thumbnail: v.thumbnail_url,
                            views: v.views,
                            likes: v.likes,
                            comments: v.comments,
                            channelTitle: filteredCreators.find(c => c.id === v.creator_id)?.name || '',
                            stats: v.analysis_data?.stats || {},
                            metrics: v.analysis_data?.metrics || {},
                            outlier: v.analysis_data?.outlier || null,
                            outlierDetails: v.analysis_data?.outlierDetails || {}
                        }));
                }
                setVideos(savedVideos);

                if (filteredCreators.length > 0 && savedVideos.length === 0) {
                    await refreshAllData(filteredCreators, savedSettings);
                }
            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };

        if (!authLoading && user) {
            loadData(user.id);
        } else if (!authLoading && !user) {
            setLoading(false);
        }
    }, [user, authLoading]);

    // Sync URL with Search Input
    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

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

    const updateFilterRoutes = (newFilters) => {
        const params = new URLSearchParams();
        Object.entries(newFilters).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== false) {
                params.set(key, value);
            }
        });
        setSettings(savedSettings);

        // Load Creators
        const res = await fetch(`/api/creators?userId=${userId}`);
        let filteredCreators = [];
        if (res.ok) {
          const data = await res.json();
          filteredCreators = data.map((c) => ({
            id: c.id,
            name: c.name,
            platform: c.platform,
            subscriberCount: c.subscriber_count,
            avatar: c.avatar_url,
            description: c.description
          }));
          setCreators(filteredCreators);
        }

        // Load Videos
        const videoRes = await fetch('/api/video');
        let savedVideos = [];
        if (videoRes.ok) {
          const videoData = await videoRes.json();
          savedVideos = videoData.map((v) => ({
            id: v.id,
            creatorId: v.creator_id,
            title: v.title,
            description: v.description,
            platform: v.platform,
            publishedAt: v.published_at,
            thumbnail: v.thumbnail_url,
            views: v.views,
            likes: v.likes,
            comments: v.comments,
            channelTitle:
              filteredCreators.find((c) => c.id === v.creator_id)?.name || '',
            stats: v.analysis_data?.stats || {},
            metrics: v.analysis_data?.metrics || {},
            outlier: v.analysis_data?.outlier || null,
            outlierDetails: v.analysis_data?.outlierDetails || {}
          }));
        }

        setVideos(savedVideos);

        // Auto refresh if no videos but creators exist
        if (filteredCreators.length > 0 && savedVideos.length === 0) {
          await refreshAllData(filteredCreators, savedSettings);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      loadData(user.id);
    } else if (!authLoading && !user) {
      setLoading(false);
    }
  }, [user, authLoading]);

  // Sync URL with Search Input
  useEffect(() => {
    setSearch(filters.search || '');
  }, [filters.search]);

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

  const updateFilterRoutes = (newFilters) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value !== null && value !== '' && value !== false) {
        params.set(key, value);
      }
    });
    router.push(`/video?${params.toString()}`);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    updateFilterRoutes(newFilters);
  };

  const handleSearch = (value) => {
    setSearch(value);
    handleFilterChange({ ...filters, search: value });
  };

  const updateFilter = (key, value) => {
    handleFilterChange({ ...filters, [key]: value });
    setActiveDropdown(null);
  };

  const togglePlatform = (platform) => {
    handleFilterChange({
      ...filters,
      platform: filters.platform === platform ? null : platform
    });
  };

  const handleSort = (sortKey) => {
    const currentSort = filters.sort;
    const currentDir = filters.sortDirection || 'desc';
    let newDir = 'desc';

    if (currentSort === sortKey && currentDir === 'desc') {
      newDir = 'asc';
    }

    handleFilterChange({ ...filters, sort: sortKey, sortDirection: newDir });
  };

  const getFilteredVideos = () => {
    let vids = [...videos];

    // 1. Search
    if (filters.search) {
      const q = filters.search.toLowerCase();
      vids = vids.filter((v) => v.title.toLowerCase().includes(q));
    }

    // 2. Platform
    if (filters.platform) {
      vids = vids.filter((v) => v.platform === filters.platform);
    }

    // 3. Outliers (Classification Type)
    if (filters.outliersOnly) {
      vids = vids.filter((v) => v.outlier === filters.outliersOnly);
    }

    // 4. Genre (Smart Classification)
    if (filters.genre && filters.genre !== 'All') {
      const creatorMap = new Map(creators.map((c) => [c.id, c]));
      vids = vids.filter((v) => {
        const creator = creatorMap.get(v.creatorId);
        if (!creator) return false;
        const genre = determineGenre(creator.name, creator.description);
        return genre === filters.genre;
      });
    }

    // 5. Channel (Specific Creator)
    if (filters.channel) {
      vids = vids.filter((v) => v.creatorId === filters.channel);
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
        vids = vids.filter((v) => new Date(v.publishedAt) >= cutoff);
      }
    }

    // 7. Sort
    if (filters.sort === 'views') {
      vids.sort((a, b) =>
        filters.sortDirection === 'asc' ? a.views - b.views : b.views - a.views
      );
    } else if (filters.sort === 'engagement') {
      vids.sort((a, b) =>
        filters.sortDirection === 'asc'
          ? (a.metrics.engagement || 0) - (b.metrics.engagement || 0)
          : (b.metrics.engagement || 0) - (a.metrics.engagement || 0)
      );
    } else {
      // Default: Most Recent
      vids.sort((a, b) =>
        filters.sortDirection === 'asc'
          ? new Date(a.publishedAt) - new Date(b.publishedAt)
          : new Date(b.publishedAt) - new Date(a.publishedAt)
      );
    }

    return vids;
  };

  const filteredVideos = getFilteredVideos();

  // Navigation Handler to return to Home or maintain current view
  const handleNavigate = (view) => {
    if (view === 'videos') return;
    router.push(`/?view=${view}`);
  };

  return (
    <Layout currentView="videos" onNavigate={handleNavigate}>
      <div className="view-container" onClick={() => setActiveDropdown(null)}>
        <div className="controls-header" onClick={(e) => e.stopPropagation()}>
          {/* Search Bar */}
          <div className="search-bar-full">
            <i
              className="fa-solid fa-magnifying-glass"
              style={{ color: '#9ca3af', marginRight: '10px' }}
            ></i>
            <input
              type="text"
              placeholder="Search for videos by topic"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
            />
            <div
              style={{
                fontSize: '12px',
                background: '#f3f4f6',
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid #e5e7eb'
              }}
            >
              ⌘ K
            </div>
          </div>

          <div className="filters-scroll-row">
            {/* Saved Filters */}
            <div className="relative">
              <button
                className={`filter-chip ${filters.savedFilter ? 'active' : ''}`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'saved' ? null : 'saved')
                }
              >
                {filters.savedFilter
                  ? SAVED_FILTERS.find((f) => f.id === filters.savedFilter)?.label
                  : 'Saved filters'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'saved' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '160px',
                    padding: '4px 0',
                    marginTop: '4px'
                  }}
                >
                  <div className="dropdown-item" onClick={() => updateFilter('savedFilter', null)}>
                    None
                  </div>
                  {SAVED_FILTERS.map((f) => (
                    <div
                      key={f.id}
                      className="dropdown-item"
                      onClick={() => updateFilter('savedFilter', f.id)}
                    >
                      {f.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Watchlist Filter */}
            <div className="relative">
              <button
                className={`filter-chip ${filters.watchlist ? 'active' : ''}`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'watchlist' ? null : 'watchlist')
                }
              >
                {filters.watchlist
                  ? WATCHLISTS.find((w) => w.id === filters.watchlist)?.label
                  : 'Watchlist'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'watchlist' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '160px',
                    padding: '4px 0',
                    marginTop: '4px'
                  }}
                >
                  <div className="dropdown-item" onClick={() => updateFilter('watchlist', null)}>
                    All
                  </div>
                  {WATCHLISTS.map((w) => (
                    <div
                      key={w.id}
                      className="dropdown-item"
                      onClick={() => updateFilter('watchlist', w.id)}
                    >
                      {w.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Channel Filter */}
            <div className="relative">
              <button
                className={`filter-chip ${filters.channel ? 'active' : ''}`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'channel' ? null : 'channel')
                }
              >
                {filters.channel
                  ? creators.find((c) => c.id === filters.channel)?.name || 'Channel'
                  : 'All Channels'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '4px' }}
                ></i>
              </button>

              {activeDropdown === 'channel' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '200px',
                    padding: '4px 0',
                    marginTop: '4px'
                  }}
                >
                  <div className="dropdown-item" onClick={() => updateFilter('channel', null)}>
                    All Channels
                  </div>
                  {creators?.map((c) => (
                    <div
                      key={c.id}
                      className="dropdown-item"
                      onClick={() => updateFilter('channel', c.id)}
                    >
                      {c.name}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Genre Filter */}
            <div className="relative">
              <button
                className={`filter-chip ${
                  filters.genre && filters.genre !== 'All' ? 'active' : ''
                }`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'genre' ? null : 'genre')
                }
              >
                {filters.genre || 'Genre'}{' '}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '4px' }}
                ></i>
              </button>

              {activeDropdown === 'genre' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '150px',
                    padding: '4px 0',
                    marginTop: '4px'
                  }}
                >
                  {GENRES.map((g) => (
                    <div
                      key={g}
                      className="dropdown-item"
                      onClick={() => updateFilter('genre', g)}
                    >
                      {g}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Date Filter */}
            <div className="relative">
              <button
                className={`filter-chip ${
                  filters.dateRange && filters.dateRange !== 'All' ? 'active' : ''
                }`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'date' ? null : 'date')
                }
              >
                {DATE_RANGES.find((d) => d.value === filters.dateRange)?.label ||
                  'Posted date'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '4px' }}
                ></i>
              </button>

              {activeDropdown === 'date' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '180px',
                    padding: '4px 0',
                    marginTop: '4px'
                  }}
                >
                  {DATE_RANGES.map((d) => (
                    <div
                      key={d.value}
                      className="dropdown-item"
                      onClick={() => updateFilter('dateRange', d.value)}
                    >
                      {d.label}
                    </div>
                )}

                <div className="grid-videos">
                    {filteredVideos.length === 0 ? (
                        <div className="col-span-full py-20 text-center text-gray-400">
                            <i className="fa-regular fa-folder-open text-4xl mb-4"></i>
                            <p>No videos match your filters.</p>
                        </div>
                    ) : filteredVideos.map((v, index) => (
                        <VideoCard 
                            key={`${v.id}-${v.platform || 'unknown'}-${index}`} 
                            video={v}
                        />
                    ))}
                </div>
              )}
            </div>

            <div style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }} />

            {/* Platforms */}
            <button
              className={`filter-chip ${filters.platform === 'tiktok' ? 'active' : ''}`}
              onClick={() => togglePlatform('tiktok')}
            >
              <i className="fa-brands fa-tiktok"></i>
            </button>
            <button
              className={`filter-chip ${filters.platform === 'instagram' ? 'active' : ''}`}
              onClick={() => togglePlatform('instagram')}
            >
              <i className="fa-brands fa-instagram"></i>
            </button>
            <button
              className={`filter-chip ${filters.platform === 'youtube' ? 'active' : ''}`}
              onClick={() => togglePlatform('youtube')}
              style={{ color: filters.platform === 'youtube' ? 'white' : 'red' }}
            >
              <i className="fa-brands fa-youtube"></i>
            </button>

            <div style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }} />

            {/* Outliers */}
            <div className="relative">
              <button
                className={`filter-chip ${filters.outliersOnly ? 'active' : ''}`}
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'outliers' ? null : 'outliers')
                }
                style={{
                  border: filters.outliersOnly ? '2px solid #2563eb' : '1px solid #d1d5db',
                  borderRadius: '20px',
                  padding: '8px 16px',
                  background: filters.outliersOnly ? '#eff6ff' : 'white',
                  color: filters.outliersOnly ? '#2563eb' : '#6b7280',
                  fontWeight: filters.outliersOnly ? '600' : '500',
                  fontSize: '14px'
                }}
              >
                {OUTLIER_OPTIONS.find((o) => o.value === filters.outliersOnly)?.label ||
                  'All Videos'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'outliers' && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    zIndex: 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    minWidth: '180px',
                    padding: '8px',
                    marginTop: '8px'
                  }}
                >
                  {OUTLIER_OPTIONS.map((o) => (
                    <div
                      key={String(o.value)}
                      onClick={() => updateFilter('outliersOnly', o.value)}
                      style={{
                        padding: '10px 14px',
                        fontSize: '15px',
                        color: '#111827',
                        cursor: 'pointer',
                        borderRadius: '6px',
                        transition: 'background 0.15s',
                        fontWeight: filters.outliersOnly === o.value ? '600' : '400'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      {o.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sort: View & Engagement */}
            <button
              className={`filter-chip ${filters.sort === 'views' ? 'active' : ''}`}
              onClick={() => handleSort('views')}
            >
              Views
              {filters.sort === 'views' && (
                <i
                  className={`fa-solid fa-arrow-${filters.sortDirection === 'asc' ? 'up' : 'down'
                    }`}
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              )}
            </button>

            <button
              className={`filter-chip ${filters.sort === 'engagement' ? 'active' : ''}`}
              onClick={() => handleSort('engagement')}
            >
              Engagement rate
              {filters.sort === 'engagement' && (
                <i
                  className={`fa-solid fa-arrow-${filters.sortDirection === 'asc' ? 'up' : 'down'
                    }`}
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              )}
            </button>
          </div>
        </div>

        {/* Active Filters Summary */}
        {(filters.genre || filters.dateRange || filters.channel) && (
          <div className="px-6 pb-2 flex gap-2 text-xs text-gray-500">
            {filters.channel && (
              <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded">
                Channel: {creators.find((c) => c.id === filters.channel)?.name}
              </span>
            )}
            {filters.genre && filters.genre !== 'All' && (
              <span className="bg-purple-50 text-purple-600 px-2 py-1 rounded">
                Genre: {filters.genre}
              </span>
            )}
            {filters.dateRange && filters.dateRange !== 'All' && (
              <span className="bg-gray-100 px-2 py-1 rounded">
                Date: {filters.dateRange}
              </span>
            )}
            <button
              onClick={() =>
                handleFilterChange({
                  ...filters,
                  channel: null,
                  genre: null,
                  dateRange: null,
                  platform: null,
                  outliersOnly: false
                })
              }
              className="hover:text-red-500 underline"
            >
              Clear all
            </button>
          </div>
        )}

       
        {loading ? (
          <VideoGridSkeleton count={12} />
        ) : (
          <div className="grid-videos">
            {filteredVideos.length === 0 ? (
              <div className="col-span-full py-20 text-center text-gray-400">
                <i className="fa-regular fa-folder-open text-4xl mb-4"></i>
                <p>No videos match your filters.</p>
              </div>
            ) : (
              filteredVideos.map((v, index) => (
                <VideoCard key={`${v.id}-${v.platform || 'unknown'}-${index}`} video={v} />
              ))
            )}
          </div>
        )}

        <style jsx>{`
          .dropdown-item {
            padding: 8px 16px;
            font-size: 13px;
            color: #374151;
            cursor: pointer;
          }
          .dropdown-item:hover {
            background-color: #f3f4f6;
          }
        `}</style>
      </div>
    </Layout>
  );
}

export default function VideoPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VideosContent />
    </Suspense>
  );
}
