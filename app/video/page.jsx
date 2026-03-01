'use client'

import { Suspense, useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Layout from '@/components/Layout'
import VideoCard from '@/components/VideoCard'
import { Storage } from '@/lib/storage'
import { determineGenre } from '@/lib/utils'
import useAuth from '@/hooks/useAuth'
import { VideoGridSkeleton } from '@/components/VideoGridSkeleton'

function VideosContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const [videos, setVideos] = useState([])
  const [creators, setCreators] = useState([])
  const [loading, setLoading] = useState(true)

  const [nextCursor, setNextCursor] = useState(null)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const nextCursorRef = useRef(null)
  const hasMoreRef = useRef(true)
  const isFetchingRef = useRef(false)
  const initDoneRef = useRef(false)

  const requestedContentIdsRef = useRef(new Set())
  const contentCacheRef = useRef(new Map())
  const abortControllerRef = useRef(null)

  const [search, setSearch] = useState('')
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 })
  const [isMobile, setIsMobile] = useState(false)

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    sort: searchParams.get('sort') || 'date',
    outliersOnly:
      searchParams.get('outliersOnly') === 'true'
        ? true
        : searchParams.get('outliersOnly') || false,
    platform: searchParams.get('platform') || null,
    genre: searchParams.get('genre') || null,
    channel: searchParams.get('channel') || null,
    dateRange: searchParams.get('dateRange') || null,
    sortDirection: searchParams.get('sortDirection') || 'desc',
    // savedFilter: searchParams.get('savedFilter') || null, // Commented out for now
    watchlist: searchParams.get('watchlist') || null,
  })

  const [settings, setSettings] = useState({
    viralThreshold: 3.0,
    viralMinViews: 2000,
  })

  // Watchlists state
  const [customWatchlists, setCustomWatchlists] = useState({})
  const [loadingWatchlists, setLoadingWatchlists] = useState(false)

  const GENRES = ['All', 'Tech', 'Food', 'Lifestyle', 'Gaming']
  const DATE_RANGES = [
    { label: 'All time', value: 'All' },
    { label: 'Last 24 hours', value: '24h' },
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 3 months', value: '3m' },
  ]
  const OUTLIER_OPTIONS = [
    { label: 'All Videos', value: false },
    { label: '🟢 Organic Viral', value: 'viral' },
    { label: '🟡 Potentially Boosted', value: 'boosted' },
    { label: '🟠 Engagement Bait', value: 'engagement_bait' },
  ]
  // SAVED_FILTERS - Commented out for now
  // const SAVED_FILTERS = [
  //   { id: 'viral', label: 'Viral Candidates' },
  //   { id: 'underrated', label: 'Underrated Gems' },
  //   { id: 'recent-hits', label: 'Recent Hits (7d)' },
  // ]
  const WATCHLISTS = [
    { id: 'favorites', label: 'Favorites' },
    { id: 'competitors', label: 'Direct Competitors' },
    { id: 'inspiration', label: 'Inspiration' },
  ]

  const { user, loading: authLoading } = useAuth()

  // Fetch watchlists from database
  const fetchWatchlists = useCallback(async () => {
    if (!user?.id) return

    setLoadingWatchlists(true)
    try {
      const res = await fetch('/api/watchlists')
      if (!res.ok) {
        return
      }

      const data = await res.json()
      if (data && data.length > 0) {
        const dbWatchlists = {}
        data.forEach((item) => {
          if (!dbWatchlists[item.watchlist_name]) {
            dbWatchlists[item.watchlist_name] = []
          }
          if (!dbWatchlists[item.watchlist_name].includes(item.creator_id)) {
            dbWatchlists[item.watchlist_name].push(item.creator_id)
          }
        })
        setCustomWatchlists(dbWatchlists)
      } else {
        setCustomWatchlists({})
      }
    } catch (err) {
      // Error fetching watchlists
    } finally {
      setLoadingWatchlists(false)
    }
  }, [user?.id])

  const loadCreators = useCallback(async (userId) => {
    const res = await fetch(`/api/creators?userId=${userId}`)
    if (!res.ok) return []

    const data = await res.json()
    return (data || []).map((c) => ({
      id: c.id,
      name: c.name,
      platform: c.platform,
      subscriberCount: c.subscriber_count,
      avatar: c.avatar_url,
      handle: c.handle,
      description: c.description,
      isSyncing: (c.sync_in_progress === true && c.sync_status === 'syncing') || c.sync_status === 'queued',
    }))
  }, [])

  const fetchVideosPage = useCallback(
    async ({ reset = false } = {}) => {
      if (!user?.id) return

      // If resetting, abort any previous fetch
      if (reset && abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      // If not resetting, don't allow overlapping fetches
      if (!reset && isFetchingRef.current) return
      if (!reset && !hasMoreRef.current) return

      let controller = null
      if (reset) {
        controller = new AbortController()
        abortControllerRef.current = controller
      }

      isFetchingRef.current = true

      if (reset) {
        setLoading(true)
        setVideos([])
        setNextCursor(null)
        setHasMore(true)

        nextCursorRef.current = null
        hasMoreRef.current = true
      } else {
        setLoadingMore(true)
      }

      try {
        const params = new URLSearchParams()
        params.set('userId', String(user.id))
        params.set('limit', '20')

        // Server-side filters
        if (filters.platform) params.set('platform', filters.platform)
        if (filters.dateRange) params.set('dateRange', filters.dateRange)
        if (filters.search) params.set('search', filters.search)
        if (filters.channel) params.set('channel', filters.channel)
        if (filters.sort) params.set('sort', filters.sort)
        if (filters.sortDirection)
          params.set('sortDirection', filters.sortDirection)
        if (filters.outliersOnly)
          params.set('outliersOnly', String(filters.outliersOnly))
        if (filters.watchlist) params.set('watchlist', filters.watchlist)

        const cursor = nextCursorRef.current
        if (!reset && cursor?.cursorPublishedAt && cursor?.cursorVideoId) {
          params.set('cursorPublishedAt', cursor.cursorPublishedAt)
          params.set('cursorVideoId', String(cursor.cursorVideoId))

          if (cursor.cursorViews) {
            params.set('cursorViews', String(cursor.cursorViews))
          }
          if (cursor.cursorEngagement) {
            params.set('cursorEngagement', String(cursor.cursorEngagement))
          }
        }

        const res = await fetch(`/api/video?${params.toString()}`, {
          signal: controller?.signal,
        })
        if (!res.ok) throw new Error('Failed to fetch videos')

        const json = await res.json()

        const incoming = (json?.data || []).map((v) => ({
          id: v.id,
          creatorId: v.creator_id,
          title: v.title || '',
          description: v.description || '',
          platform: v.platform,
          publishedAt: v.published_at,
          thumbnail: v.thumbnail_url,
          views: v.views || 0,
          likes: v.likes || 0,
          comments: v.comments || 0,
          stats: v.analysis_data?.stats || {},
          metrics: v.analysis_data?.metrics || {},
          outlier: v.analysis_data?.outlier || null,
          outlierDetails: v.analysis_data?.outlierDetails || {},
          has_content: Boolean(v.has_content),
        }))

        setVideos((prev) => (reset ? incoming : [...prev, ...incoming]))

        setNextCursor(json?.nextCursor || null)
        nextCursorRef.current = json?.nextCursor || null

        const hm = Boolean(json?.hasMore)
        setHasMore(hm)
        hasMoreRef.current = hm
      } catch (err) {
        if (err.name === 'AbortError') return
        // Error fetching videos page
      } finally {
        if (reset && abortControllerRef.current !== controller) return

        isFetchingRef.current = false
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [user, filters],
  )

  const fetchVideoContent = useCallback(async (videoId, platform) => {
    if (!videoId || !platform) return

    if (contentCacheRef.current.has(videoId)) return
    if (requestedContentIdsRef.current.has(videoId)) return

    requestedContentIdsRef.current.add(videoId)

    try {
      const res = await fetch(
        `/api/video/content?videoId=${encodeURIComponent(videoId)}&platform=${encodeURIComponent(platform)}`,
      )

      if (!res.ok) {
        requestedContentIdsRef.current.delete(videoId)
        return
      }

      const json = await res.json()

      // if API returns no useful content, allow retry later
      const hasUseful =
        Boolean(json?.title) ||
        Boolean(json?.thumbnail_url) ||
        Boolean(json?.description)

      if (!hasUseful) {
        requestedContentIdsRef.current.delete(videoId)
        return
      }

      contentCacheRef.current.set(videoId, json)

      setVideos((prev) =>
        prev.map((v) => {
          if (v.id !== videoId) return v

          return {
            ...v,
            title: json?.title ?? v.title,
            description: json?.description ?? v.description,
            thumbnail: json?.thumbnail_url ?? v.thumbnail,
            stats: json?.analysis_data?.stats ?? v.stats,
            metrics: json?.analysis_data?.metrics ?? v.metrics,
            outlier: json?.analysis_data?.outlier ?? v.outlier,
            outlierDetails:
              json?.analysis_data?.outlierDetails ?? v.outlierDetails,
            has_content: Boolean(json?.has_content),
          }
        }),
      )
    } catch (err) {
      requestedContentIdsRef.current.delete(videoId)
      // Error fetching video content
    }
  }, [])

  // Synchronize state with URL searchParams (handles back/forward and direct navigation)
  useEffect(() => {
    const newFilters = {
      search: searchParams.get('search') || '',
      sort: searchParams.get('sort') || 'date',
      outliersOnly:
        searchParams.get('outliersOnly') === 'true'
          ? true
          : searchParams.get('outliersOnly') || false,
      platform: searchParams.get('platform') || null,
      genre: searchParams.get('genre') || null,
      channel: searchParams.get('channel') || null,
      dateRange: searchParams.get('dateRange') || 'All',
      sortDirection: searchParams.get('sortDirection') || 'desc',
      // savedFilter: searchParams.get('savedFilter') || null, // Commented out for now
      watchlist: searchParams.get('watchlist') || null,
    }
    setFilters(newFilters)
  }, [searchParams])

  useEffect(() => {
    const init = async () => {
      if (authLoading) return
      if (!user?.id) {
        return
      }

      if (initDoneRef.current) return
      initDoneRef.current = true

      try {
        setLoading(true)

        const savedSettings = Storage.get('sa_settings', {
          viralThreshold: 3.0,
          viralMinViews: 2000,
        })
        setSettings(savedSettings)

        const creatorList = await loadCreators(user.id)
        setCreators(creatorList)

        // Fetch watchlists
        await fetchWatchlists()
      } catch (error) {
        // Error loading data
        setLoading(false)
      }
    }

    init()
  }, [user, authLoading, loadCreators, fetchWatchlists])

  // Generate dynamic watchlist options (only custom watchlists)
  const watchlistOptions = useMemo(() => {
    const options = []

    // Custom watchlists from database
    Object.entries(customWatchlists).forEach(([name, creatorIds]) => {
      if (name && name !== 'null' && name !== 'undefined' && creatorIds.length > 0) {
        options.push({ id: name, label: name, type: 'custom' })
      }
    })

    return options
  }, [customWatchlists])

  // Handle re-fetch when filters change (including initial fetch)
  useEffect(() => {
    if (!user?.id) return
    fetchVideosPage({ reset: true })
  }, [
    user?.id,
    filters.platform,
    filters.dateRange,
    filters.channel,
    filters.sort,
    filters.sortDirection,
    filters.outliersOnly,
    filters.search, // Search is now included here, debouncing is handled by user typing -> URL update
    filters.watchlist, // Re-fetch when watchlist changes
  ])

  // Handle re-fetch when mapping data is loaded
  useEffect(() => {
    if (
      user?.id &&
      creators.length > 0 &&
      !videos.length &&
      !isFetchingRef.current
    ) {
      fetchVideosPage({ reset: true })
    }
  }, [creators.length])

  const updateFilterRoutes = (newFilters) => {
    const params = new URLSearchParams()
    Object.entries(newFilters).forEach(([key, value]) => {
      // Skip default values to keep URL clean
      if (key === 'sort' && value === 'date') return;
      if (key === 'sortDirection' && value === 'desc') return;
      if (key === 'dateRange' && value === 'All') return;

      if (value !== null && value !== '' && value !== false) {
        params.set(key, value)
      }
    })
    router.push(`/video?${params.toString()}`)
  }

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters)
    updateFilterRoutes(newFilters)
  }

  const handleSearch = (value) => {
    setSearch(value)
  }

  // Debounced URL search param update
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search === (searchParams.get('search') || '')) return

      const params = new URLSearchParams(searchParams)
      if (search) params.set('search', search)
      else params.delete('search')
      router.push(`${pathname}?${params.toString()}`)
    }, 500)
    return () => clearTimeout(timer)
  }, [search, pathname, router, searchParams])

  // Mobile detection and dropdown positioning
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth <= 767)
    }

    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)

    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

  // Close dropdown on scroll
  // Close dropdown on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (activeDropdown) {
        setActiveDropdown(null)
      }
    }

    if (activeDropdown) {
      // Listen to window scroll
      window.addEventListener('scroll', handleScroll, { passive: true })

      // Also listen to scroll on the filters container (for horizontal scroll)
      const filtersContainer = document.querySelector('.filters-scroll-row')
      if (filtersContainer) {
        filtersContainer.addEventListener('scroll', handleScroll, { passive: true })
      }

      return () => {
        window.removeEventListener('scroll', handleScroll)
        if (filtersContainer) {
          filtersContainer.removeEventListener('scroll', handleScroll)
        }
      }
    }
  }, [activeDropdown])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!activeDropdown) return

      // Check if click is on a dropdown button or inside a dropdown menu
      const isDropdownButton = event.target.closest('.filter-chip')
      const isDropdownMenu = event.target.closest('.dropdown-menu')

      // If click is outside both button and menu, close dropdown
      if (!isDropdownButton && !isDropdownMenu) {
        setActiveDropdown(null)
      }
    }

    if (activeDropdown) {
      // Add slight delay to prevent immediate closing when opening
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside, true)
      }, 0)

      return () => {
        document.removeEventListener('click', handleClickOutside, true)
      }
    }
  }, [activeDropdown])

  // Refetch creators when channel dropdown is opened to get latest sync status
  useEffect(() => {
    if (activeDropdown === 'channel' && user?.id) {
      loadCreators(user.id).then(setCreators)
    }
  }, [activeDropdown, user?.id, loadCreators])

  const calculateDropdownPosition = (buttonElement) => {
    if (!buttonElement || !isMobile) return { top: 0, left: 0 }

    const rect = buttonElement.getBoundingClientRect()
    const viewportWidth = window.innerWidth

    // Get the actual left position from the button
    let left = rect.left

    // Ensure dropdown doesn't go off screen on the right
    // Use a max width estimate based on content type
    const estimatedWidth = 160
    if (left + estimatedWidth > viewportWidth - 16) {
      left = Math.max(16, viewportWidth - estimatedWidth - 16)
    }

    // Ensure minimum 16px from left edge
    left = Math.max(16, left)

    return {
      top: rect.bottom + window.scrollY + 4,
      left: left,
    }
  }

  const handleDropdownToggle = (dropdownType, event) => {
    if (activeDropdown === dropdownType) {
      setActiveDropdown(null)
    } else {
      if (isMobile && event?.currentTarget) {
        const position = calculateDropdownPosition(event.currentTarget)
        setDropdownPosition(position)
      }
      setActiveDropdown(dropdownType)
    }
  }

  const updateFilter = (key, value) => {
    const newFilters = { ...filters, [key]: value }

    // When selecting a watchlist, clear channel filter to fetch all videos
    if (key === 'watchlist' && value !== null) {
      newFilters.channel = null
    }
    // When selecting a channel, clear watchlist filter
    if (key === 'channel' && value !== null) {
      newFilters.watchlist = null
    }

    setFilters(newFilters)
    updateFilterRoutes(newFilters)
    setActiveDropdown(null)
  }

  const togglePlatform = (platform) => {
    handleFilterChange({
      ...filters,
      platform: filters.platform === platform ? null : platform,
    })
  }

  const handleSort = (sortKey) => {
    const currentSort = filters.sort
    const currentDir = filters.sortDirection || 'desc'
    let newDir = 'desc'

    if (currentSort === sortKey && currentDir === 'desc') newDir = 'asc'
    handleFilterChange({ ...filters, sort: sortKey, sortDirection: newDir })
  }

  const mergedVideos = videos.map((v) => {
    const creator = creators.find((c) => c.id === v.creatorId)
    return {
      ...v,
      channelTitle: creator?.name || '',
      channelAvatar: creator?.avatar || '',
      channelHandle: creator?.handle || '',
    }
  })

  const getFilteredVideos = () => {
    let vids = [...mergedVideos]

    if (filters.genre && filters.genre !== 'All') {
      const creatorMap = new Map(creators.map((c) => [c.id, c]))
      vids = vids.filter((v) => {
        const creator = creatorMap.get(v.creatorId)
        if (!creator) return false
        const genre = determineGenre(creator.name, creator.description)
        return genre === filters.genre
      })
    }

    // Watchlist filtering (custom watchlists only)
    if (filters.watchlist && customWatchlists[filters.watchlist]) {
      const watchlistCreatorIds = customWatchlists[filters.watchlist].map(id => String(id))
      vids = vids.filter((v) => watchlistCreatorIds.includes(String(v.creatorId)))
    }

    if (filters.sort) {
      vids.sort((a, b) => {
        let valA = 0
        let valB = 0

        if (filters.sort === 'views') {
          valA = a.views || 0
          valB = b.views || 0
        } else if (filters.sort === 'engagement') {
          // Calculate engagement rate: (likes + comments) / views
          const engA = a.views ? ((a.likes || 0) + (a.comments || 0)) / a.views : 0
          const engB = b.views ? ((b.likes || 0) + (b.comments || 0)) / b.views : 0
          valA = engA
          valB = engB
        }

        if (filters.sortDirection === 'asc') {
          return valA - valB
        } else {
          return valB - valA
        }
      })
    }

    return vids
  }

  const filteredVideos = getFilteredVideos()

  useEffect(() => {
    if (!filteredVideos.length) return

    const candidates = filteredVideos.filter(
      (v) => (!v.has_content || !v.thumbnail || !v.title) && v.id && v.platform,
    )

    if (!candidates.length) return

    candidates.slice(0, 12).forEach((v) => {
      fetchVideoContent(v.id, v.platform)
    })
  }, [filteredVideos, fetchVideoContent])

  useEffect(() => {
    const onScroll = () => {
      if (isFetchingRef.current) return
      if (!hasMoreRef.current) return

      const scrollTop = window.scrollY
      const viewportHeight = window.innerHeight
      const fullHeight = document.documentElement.scrollHeight

      if (scrollTop + viewportHeight >= fullHeight * 0.8) {
        fetchVideosPage()
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [fetchVideosPage])

  const handleNavigate = (view) => {
    if (view === 'videos') return
    router.push(`/?view=${view}`)
  }

  if (!mounted) return null

  return (
    <Layout currentView="videos" onNavigate={handleNavigate}>
      <div className="view-container">
        <div className="controls-header">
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
                border: '1px solid #e5e7eb',
              }}
            >
              ⌘ K
            </div>
          </div>

          <div className="filters-scroll-row">
            {/* Saved Filters - Commented out for now */}
            {/* <div className="relative">
              <button
                className={`filter-chip ${filters.savedFilter ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('saved', e)}
              >
                {filters.savedFilter
                  ? SAVED_FILTERS.find((f) => f.id === filters.savedFilter)
                    ?.label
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
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '120px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '170px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                  }}
                >
                  <div
                    className="dropdown-item"
                    onClick={() => updateFilter('savedFilter', null)}
                  >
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
            </div> */}

            <div className="relative">
              <button
                className={`filter-chip ${filters.watchlist ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('watchlist', e)}
              >
                {filters.watchlist
                  ? watchlistOptions.find((w) => w.id === filters.watchlist)?.label || filters.watchlist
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
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '110px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '170px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                  }}
                >
                  <div
                    className="dropdown-item"
                    onClick={() => updateFilter('watchlist', null)}
                  >
                    All
                  </div>
                  {watchlistOptions.map((w) => (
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

            <div className="relative">
              <button
                className={`filter-chip ${filters.channel ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('channel', e)}
              >
                {filters.channel
                  ? creators.find((c) => c.id === filters.channel)?.name ||
                  'Channel'
                  : 'All Channels'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'channel' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '120px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '160px',
                    width: isMobile ? 'auto' : 'auto',
                    maxHeight: '300px',
                    overflowY: 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                  }}
                >
                  <div
                    className="dropdown-item"
                    onClick={() => updateFilter('channel', null)}
                  >
                    All Channels
                  </div>
                  {creators?.map((c) => (
                    <div
                      key={c.id}
                      className="dropdown-item"
                      onClick={() => !c.isSyncing && updateFilter('channel', c.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 8px',
                        opacity: c.isSyncing ? 0.6 : 1,
                        cursor: c.isSyncing ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {c.isSyncing && (
                        <i
                          className="fa-solid fa-spinner fa-spin"
                          style={{
                            fontSize: '10px',
                            color: '#9ca3af',
                          }}
                        ></i>
                      )}
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <img
                          src={
                            (c.platform === 'tiktok' ||
                              c.platform === 'instagram') &&
                              c.avatar
                              ? (c.avatar.includes('cloudinary.com') || c.avatar.includes('r2.dev') || c.avatar.includes('cdn.emulaince.com') ? c.avatar : `/api/image-proxy?url=${encodeURIComponent(c.avatar)}`)
                              : c.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=random`
                          }
                          alt=""
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1px solid #e5e7eb',
                          }}
                          referrerPolicy="no-referrer"
                        />
                        <div
                          style={{
                            position: 'absolute',
                            bottom: '-2px',
                            right: '-2px',
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '6px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                          }}
                        >
                          <i
                            className={
                              c.platform === 'tiktok'
                                ? 'fa-brands fa-tiktok'
                                : c.platform === 'instagram'
                                  ? 'fa-brands fa-instagram'
                                  : 'fa-brands fa-youtube'
                            }
                            style={{
                              color:
                                c.platform === 'youtube'
                                  ? '#ef4444'
                                  : '#374151',
                            }}
                          ></i>
                        </div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#111827',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {c.name}
                        </div>
                        {c.handle && (
                          <div
                            style={{
                              fontSize: '10px',
                              color: '#6b7280',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            @{c.handle.replace('@', '')}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                className={`filter-chip ${filters.genre && filters.genre !== 'All' ? 'active' : ''
                  }`}
                onClick={(e) => handleDropdownToggle('genre', e)}
              >
                {filters.genre || 'Genre'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'genre' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '100px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '130px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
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

            <div className="relative">
              <button
                className={`filter-chip ${filters.dateRange && filters.dateRange !== 'All'
                  ? 'active'
                  : ''
                  }`}
                onClick={(e) => handleDropdownToggle('date', e)}
              >
                {DATE_RANGES.find((d) => d.value === filters.dateRange)
                  ?.label || 'Posted date'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'date' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '120px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '150px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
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
                  ))}
                </div>
              )}
            </div>

            <div
              style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }}
            />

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
              className={`filter-chip youtube-chip ${filters.platform === 'youtube' ? 'active' : ''}`}
              onClick={() => togglePlatform('youtube')}
            >
              <i className="fa-brands fa-youtube"></i>
            </button>

            <div
              style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }}
            />

            <div className="relative">
              <button
                className={`filter-chip ${filters.outliersOnly ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('outliers', e)}
              >
                {OUTLIER_OPTIONS.find((o) => o.value === filters.outliersOnly)
                  ?.label || 'All Videos'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'outliers' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 'auto',
                    right: isMobile ? 'auto' : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    minWidth: '150px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '150px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '8px',
                    marginTop: isMobile ? 0 : '8px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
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
                        transition: 'all 0.2s ease',
                        fontWeight:
                          filters.outliersOnly === o.value ? '600' : '400',
                        background: filters.outliersOnly === o.value ? 'rgba(109, 40, 217, 0.15)' : 'transparent',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = filters.outliersOnly === o.value ? 'rgba(109, 40, 217, 0.15)' : 'rgba(109, 40, 217, 0.08)';
                        e.currentTarget.style.color = '#6d28d9';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = filters.outliersOnly === o.value ? 'rgba(109, 40, 217, 0.15)' : 'transparent';
                        e.currentTarget.style.color = '#111827';
                      }}
                    >
                      {o.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                className={`filter-chip ${filters.sort === 'views' ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('views', e)}
              >
                {filters.sort === 'views'
                  ? filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'
                  : 'Views'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'views' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '130px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '150px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                  }}
                >
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'date', sortDirection: 'desc' })
                      setActiveDropdown(null)
                    }}
                  >
                    All
                  </div>
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'views', sortDirection: 'asc' })
                      setActiveDropdown(null)
                    }}
                  >
                    Ascending
                  </div>
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'views', sortDirection: 'desc' })
                      setActiveDropdown(null)
                    }}
                  >
                    Descending
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                className={`filter-chip ${filters.sort === 'engagement' ? 'active' : ''}`}
                onClick={(e) => handleDropdownToggle('engagement', e)}
              >
                {filters.sort === 'engagement'
                  ? filters.sortDirection === 'asc' ? 'Lowest' : 'Highest'
                  : 'Engagement rate'}
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ fontSize: '10px', marginLeft: '6px' }}
                ></i>
              </button>

              {activeDropdown === 'engagement' && (
                <div
                  className="dropdown-menu"
                  style={{
                    position: isMobile ? 'fixed' : 'absolute',
                    top: isMobile ? dropdownPosition.top : '100%',
                    left: isMobile ? dropdownPosition.left : 0,
                    zIndex: isMobile ? 10000 : 50,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    minWidth: '130px',
                    maxWidth: isMobile ? 'calc(100vw - 32px)' : '150px',
                    width: isMobile ? 'auto' : 'auto',
                    padding: '4px 0',
                    marginTop: isMobile ? 0 : '4px',
                    boxSizing: 'border-box',
                    WebkitTransform: 'translateZ(0)',
                    transform: 'translateZ(0)',
                  }}
                >
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'date', sortDirection: 'desc' })
                      setActiveDropdown(null)
                    }}
                  >
                    All
                  </div>
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'engagement', sortDirection: 'asc' })
                      setActiveDropdown(null)
                    }}
                  >
                    Lowest
                  </div>
                  <div
                    className="dropdown-item"
                    onClick={() => {
                      handleFilterChange({ ...filters, sort: 'engagement', sortDirection: 'desc' })
                      setActiveDropdown(null)
                    }}
                  >
                    Highest
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {loading || authLoading ? (
          <VideoGridSkeleton count={12} />
        ) : (
          <>
            <div className="grid-videos">
              {filteredVideos.length === 0 ? (
                <div className="col-span-full py-20 text-center text-gray-400">
                  <i className="fa-regular fa-folder-open text-4xl mb-4"></i>
                  <p>No videos match your filters.</p>
                </div>
              ) : (
                filteredVideos.map((v, index) => (
                  <VideoCard
                    key={`${v.id}-${v.platform || 'unknown'}-${index}`}
                    video={v}
                    onVisible={() => {
                      const missing = !v.has_content || !v.thumbnail || !v.title
                      if (missing) fetchVideoContent(v.id, v.platform)
                    }}
                  />
                ))
              )}
            </div>

            {loadingMore && (
              <div
                style={{
                  padding: '30px',
                  textAlign: 'center',
                  color: '#6b7280',
                }}
              >
                Loading more...
              </div>
            )}

            {!hasMore && videos.length > 0 && (
              <div
                style={{
                  padding: '30px',
                  textAlign: 'center',
                  color: '#9ca3af',
                }}
              >
                You reached the end ✅
              </div>
            )}
          </>
        )}

        <style jsx>{`
          .dropdown-item {
            padding: 8px 16px;
            font-size: 13px;
            color: #374151;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          .dropdown-item:hover {
            background-color: rgba(109, 40, 217, 0.08);
            color: #6d28d9;
          }
          .dropdown-item:active {
            background-color: rgba(109, 40, 217, 0.15);
            color: #6d28d9;
            font-weight: 600;
          }
        `}</style>
      </div>
    </Layout>
  )
}

export default function VideoPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VideosContent />
    </Suspense>
  )
}
