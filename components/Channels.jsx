'use client'

import { formatNumber, determineGenre } from '@/lib/utils'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useMemo, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import CreatorModal from './channels/CreatorModal'
import useAuth from '@/hooks/useAuth'
import Skeleton from '@/components/ui/Skeleton'
import { apiUtil } from '@/lib/api/apiUtil'

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='

const getCreatorAvatarSrc = (creator) => {
  if (!creator?.avatar) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(creator?.name || 'Creator')}&background=random`
  }

  if (
    creator.avatar.includes('cloudinary.com') ||
    creator.avatar.includes('r2.dev') ||
    creator.avatar.includes('cdn.emulaince.com')
  ) {
    return creator.avatar
  }

  return `/api/image-proxy?url=${encodeURIComponent(creator.avatar)}`
}

function LazyAvatarImage({
  creator,
  className,
  alt,
  style,
  width,
  height,
  onError,
}) {
  const imgRef = useRef(null)
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof window !== 'undefined' && typeof window.IntersectionObserver === 'undefined'
  )

  useEffect(() => {
    const node = imgRef.current

    if (!node || shouldLoad) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShouldLoad(true)
            observer.disconnect()
          }
        })
      },
      { rootMargin: '200px 0px' }
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [shouldLoad])

  return (
    <img
      ref={imgRef}
      src={shouldLoad ? getCreatorAvatarSrc(creator) : TRANSPARENT_PIXEL}
      className={className}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      style={style}
      onError={onError}
    />
  )
}

export default function Channels({
  creators,
  pendingCreators = [],
  onAddChannel,
  onRemoveChannel,
  isLoading = false,
  isLoadingMore = false,
  pagination = { page: 1, totalPages: 0, total: 0 },
  onLoadMore,
}) {
  const router = useRouter()
  const hasUserScrolledRef = useRef(false)
  const [selectedGenre, setSelectedGenre] = useState('All')
  const [selectedCreator, setSelectedCreator] = useState(null)
  const { user } = useAuth()

  // Custom watchlists from database: { "My List": ["creator_id_1", "creator_id_2"] }
  const [customAssignments, setCustomAssignments] = useState({})

  // Dropdown state for responsive genre filter
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 })
  const [isMobile, setIsMobile] = useState(false)

  // Load watchlists from database on mount
  useEffect(() => {
    let isMounted = true

    if (!user?.id) {
      return () => {
        isMounted = false
      }
    }

    apiUtil
      .get('/api/watchlists')
      .then((data) => {
        if (!isMounted) return

        if (data && data.length > 0) {
          const dbAssignments = {}
          data.forEach((item) => {
            if (!dbAssignments[item.watchlist_name]) {
              dbAssignments[item.watchlist_name] = []
            }
            if (!dbAssignments[item.watchlist_name].includes(item.creator_id)) {
              dbAssignments[item.watchlist_name].push(item.creator_id)
            }
          })

          setCustomAssignments(dbAssignments)
        } else {
          setCustomAssignments({})
        }
      })
      .catch((err) => {
        console.error('Error fetching watchlists:', err)
      })

    return () => {
      isMounted = false
    }
  }, [user?.id])

  // Mobile detection
  useEffect(() => {
    const checkIsMobile = () => setIsMobile(window.innerWidth < 768)
    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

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

      // Also listen to scroll on the channels header container
      const channelsHeader = document.querySelector('.channels-header-actions')
      if (channelsHeader) {
        channelsHeader.addEventListener('scroll', handleScroll, { passive: true })
      }

      return () => {
        window.removeEventListener('scroll', handleScroll)
        if (channelsHeader) {
          channelsHeader.removeEventListener('scroll', handleScroll)
        }
      }
    }
  }, [activeDropdown])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!activeDropdown) return

      // Check if click is on the dropdown button or inside the dropdown menu
      const isDropdownButton = event.target.closest('.channels-filter-select')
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

  const calculateDropdownPosition = (buttonElement) => {
    if (!buttonElement || !isMobile) return { top: 0, left: 0, width: 0 }

    const rect = buttonElement.getBoundingClientRect()

    // On mobile, match the button's exact position and width
    return {
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    }
  }

  const handleDropdownToggle = (event) => {
    if (activeDropdown === 'genre') {
      setActiveDropdown(null)
    } else {
      // Always calculate position when opening, even if not mobile
      // This ensures the position is ready when needed
      if (event?.currentTarget) {
        const position = calculateDropdownPosition(event.currentTarget)
        setDropdownPosition(position)
      }
      setActiveDropdown('genre')
    }
  }

  // Derive genres from creators
  const hydratedCreators = useMemo(() => {
    const pendingIds = new Set(pendingCreators.map(p => p.id));
    const allCreators = [
      ...pendingCreators.map(p => ({ ...p, isPending: true })),
      ...creators.filter(c => !pendingIds.has(c.id))
    ];
    return allCreators.map(c => ({
      ...c,
      genre:
        c.genre ||
        (c.name ? determineGenre(c.name, c.description || '') : 'General'),
    }))
  }, [creators, pendingCreators])

  const genres = ['All', ...new Set(hydratedCreators.map((c) => c.genre))]

  const filteredCreators =
    selectedGenre === 'All'
      ? hydratedCreators
      : hydratedCreators.filter((c) => c.genre === selectedGenre)

  useEffect(() => {
    if (!pagination?.hasMore || isLoading || isLoadingMore) {
      return undefined
    }

    let ticking = false

    const handleScroll = () => {
      if (ticking) return

      ticking = true
      window.requestAnimationFrame(() => {
        if (window.scrollY > 0) {
          hasUserScrolledRef.current = true
        }

        const scrollPosition = window.innerHeight + window.scrollY
        const pageHeight = document.documentElement.scrollHeight
        const isNearBottom = scrollPosition >= pageHeight - 500

        if (hasUserScrolledRef.current && isNearBottom) {
          onLoadMore?.()
        }

        ticking = false
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [pagination?.hasMore, isLoading, isLoadingMore, onLoadMore])

  // Group for Watchlist Sidebar
  const sidebarGroups = useMemo(() => {
    const platforms = {
      Instagram: hydratedCreators.filter((c) => c.platform === 'instagram'),
      TikTok: hydratedCreators.filter((c) => c.platform === 'tiktok'),
      YouTube: hydratedCreators.filter((c) => c.platform === 'youtube'),
    }

    const smart = {
      Trending: hydratedCreators.filter((c) => c.subscriberCount > 500000),
    }

    const watchlists = {}
    Object.entries(customAssignments).forEach(([name, ids]) => {
      // Filter out invalid names
      if (!name || name === 'null' || name === 'undefined' || name === '--- Create New Watchlist ---') return;

      const members = hydratedCreators.filter(c => ids.includes(c.id));
      if (members.length > 0) {
        watchlists[name] = members
      }
    })

    return { platforms, smart, watchlists }
  }, [hydratedCreators, customAssignments])

  const mockAvatars = (creators) =>
    creators
      .slice(0, 4)
      .map((c, i) => (
        <div
          key={c.id}
          style={{
            width: '24px',
            height: '24px',
            flexShrink: 0,
            marginLeft: i > 0 ? '-8px' : '0',
          }}
        >
          <LazyAvatarImage
            creator={c}
            alt=""
            className="watchlist-avatar-mini"
            width="24"
            height="24"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover',
              display: 'block',
              border: '2px solid white',
            }}
          />
        </div>
      ))

  // Extract watchlist names for the modal - ONLY user created ones
  const watchlistOptions = Object.keys(sidebarGroups.watchlists)

  const handleAddToWatchlist = async (creator, listName, isNew) => {
    const currentIds = customAssignments[listName] || []
    if (!currentIds.includes(creator.id)) {
      // Save to database first
      if (user?.id) {
        try {
          // 1. Add to the chosen watchlist
          await apiUtil.post('/api/watchlists', {
            platform: creator.platform,
            creator_name: creator.name,
            creator_id: creator.id,
            watchlist_name: listName,
          })

          // 2. Also add to platform-specific default if custom
          const platformDefault = creator.platform.charAt(0).toUpperCase() + creator.platform.slice(1);
          if (listName !== platformDefault) {
            await apiUtil.post('/api/watchlists', {
              platform: creator.platform,
              creator_name: creator.name,
              creator_id: creator.id,
              watchlist_name: platformDefault,
            })
          }

          // Refresh watchlists from database
          await fetchWatchlists()
          toast.success(`Added ${creator.name} to ${listName}`)
        } catch (err) {
          console.error('Error saving to database:', err)
          toast.error('Failed to add to watchlist. Please try again.')
        }
      }
    } else {
      toast.info(`${creator.name} is already in ${listName}`)
    }
    setSelectedCreator(null)
  }

  return (
    <div>
      <div className="channels-header-actions">
        <div className="channels-header-group">
          <Link
            href="/channels/discover"
            className="btn-discover"
            style={{ textDecoration: 'none' }}
          >
            <i className="fa-solid fa-wand-magic-sparkles"></i> Discover
            channels
          </Link>

          {/* Genre Filter */}
          <div className="relative channels-filter-wrapper">
            <button
              onClick={handleDropdownToggle}
              className={`channels-filter-select ${activeDropdown === 'genre' ? 'active' : ''}`}
            >
              {selectedGenre}
              <i
                className="fa-solid fa-chevron-down"
                style={{ fontSize: '10px' }}
              />
            </button>

            {activeDropdown === 'genre' && (
              <div
                className="dropdown-menu"
                style={{
                  position: isMobile ? 'fixed' : 'absolute',
                  top: isMobile ? `${dropdownPosition.top}px` : '100%',
                  left: isMobile ? `${dropdownPosition.left}px` : 0,
                  right: isMobile ? `${window.innerWidth - dropdownPosition.left - dropdownPosition.width}px` : 'auto',
                  zIndex: isMobile ? 10000 : 50,
                  width: isMobile ? `${dropdownPosition.width}px` : '100%',
                  boxSizing: 'border-box',
                  WebkitTransform: 'translateZ(0)',
                  transform: 'translateZ(0)',
                }}
              >
                {genres.map((g) => (
                  <div
                    key={g}
                    className="dropdown-item"
                    onClick={() => {
                      setSelectedGenre(g)
                      setActiveDropdown(null)
                    }}
                    style={{
                      backgroundColor: selectedGenre === g ? 'rgba(109, 40, 217, 0.15)' : 'transparent',
                      color: selectedGenre === g ? '#6d28d9' : '#374151',
                      fontWeight: selectedGenre === g ? '600' : '400'
                    }}
                  >
                    {g}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button className="btn-secondary" onClick={onAddChannel}>
          <i className="fa-solid fa-plus"></i> Add manually
        </button>
      </div>

      <div className="channels-layout">
        <div className="channels-main">
          <div className="grid-channels-pills">
            {isLoading ? (
              Array.from({ length: 9 }).map((_, i) => (
                <div key={`skeleton-${i}`} className="card-channel-pill" style={{ opacity: 0.7, pointerEvents: 'none' }}>
                  <div className="channel-avatar-wrapper" style={{ flexShrink: 0 }}>
                    <Skeleton variant="avatar" width="40px" height="40px" />
                  </div>
                  <div className="channel-info" style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                    <Skeleton variant="text" width="60%" height="14px" />
                    <Skeleton variant="text" width="40%" height="10px" />
                  </div>
                </div>
              ))
            ) : filteredCreators.length === 0 ? (
              <div
                style={{
                  gridColumn: '1/-1',
                  textAlign: 'center',
                  padding: '2rem',
                  color: '#6b7280',
                }}
              >
                No channels found for this filter.
              </div>
            ) : (
              filteredCreators.map((c) => {
                const isImporting = c.importStatus === 'importing'

                return (
                  <div
                    onClick={() =>
                      !isImporting && !c.isPending && setSelectedCreator(c)
                    }
                    key={c.id || `pending-${c.handle}`}
                    className="card-channel-pill"
                    style={{
                      cursor:
                        isImporting || c.isPending ? 'default' : 'pointer',
                      position: 'relative',
                      filter:
                        isImporting || c.isPending
                          ? 'grayscale(0.7)'
                          : 'grayscale(0)',
                      opacity: isImporting || c.isPending ? 0.85 : 1,
                      transition: 'filter 0.5s ease, opacity 0.5s ease',
                    }}
                  >
                    {/* Importing Progress Overlay */}
                    {isImporting && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          background:
                            'linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.1), transparent)',
                          animation: 'shimmer 1.5s infinite',
                          borderRadius: 'inherit',
                          pointerEvents: 'none',
                          zIndex: 1,
                        }}
                      />
                    )}

                    <div
                      className="channel-avatar-wrapper"
                      style={{ flexShrink: 0 }}
                    >
                      <LazyAvatarImage
                        creator={c}
                        className="channel-avatar"
                        alt={c.name}
                        width="40"
                        height="40"
                        style={{
                          filter: isImporting
                            ? 'grayscale(0.5)'
                            : 'grayscale(0)',
                          transition: 'filter 0.5s ease',
                        }}
                      />
                      <div className="channel-platform-icon">
                        {c.platform === 'tiktok' ? (
                          <i className="fa-brands fa-tiktok"></i>
                        ) : c.platform === 'instagram' ? (
                          <div style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <i className="fa-brands fa-instagram" style={{ color: 'white', fontSize: '10px' }}></i>
                          </div>
                        ) : (
                          <i className="fa-brands fa-youtube"></i>
                        )}
                      </div>
                    </div>
                    <div className="channel-info">
                      <h3
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                        {c.name}
                      </h3>
                      {isImporting && (
                        <span style={{ fontSize: '12px', color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '8px' }}></i>
                          {c.importedCount > 0 ? `${c.importedCount} videos` : 'Importing...'}
                        </span>
                      )}
                      {c.isPending && (
                        <span style={{
                          fontSize: '14px',
                          fontWeight: '600',
                          color: '#d97706',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          marginLeft: '12px',
                          backgroundColor: '#fef3c7',
                          padding: '2px 10px',
                          borderRadius: '12px',
                          border: '1px solid #fcd34d'
                        }}>
                          <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '12px' }}></i>
                          Processing
                        </span>
                      )}
                      <p style={{ margin: 0 }}>
                        {formatNumber(c.subscriberCount)} subs
                      </p>
                    </div>
                    {!isImporting && !c.isPending && (
                      <button
                        className="btn-icon-danger"
                        onClick={(e) => {
                          e.stopPropagation()
                          onRemoveChannel(c.id)
                        }}
                        title="Remove channel"
                        style={{
                          marginLeft: 'auto',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          color: '#ef4444',
                          padding: '8px',
                        }}
                      >
                        <i className="fa-regular fa-trash-can"></i>
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {(pagination.hasMore || isLoadingMore) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginTop: '20px',
                flexWrap: 'wrap',
                opacity: isLoadingMore ? 0.7 : 1,
                transition: 'opacity 0.2s ease',
                minHeight: '56px',
                padding: '12px 16px',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                background: '#f9fafb',
              }}
            >
              <div style={{ color: '#6b7280', fontSize: '14px' }}>
                {isLoadingMore
                  ? `Loading more channels...`
                  : `Loaded ${creators.length} of ${pagination.total || creators.length} channels • Page ${pagination.page} of ${pagination.totalPages || 1}`}
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onLoadMore?.()}
                disabled={isLoadingMore}
                style={{
                  opacity: isLoadingMore ? 0.6 : 1,
                  cursor: isLoadingMore ? 'not-allowed' : 'pointer',
                }}
              >
                {isLoadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}

          {!pagination.hasMore && !isLoading && creators.length > 0 && pagination.total > 0 && (
            <div
              style={{
                marginTop: '20px',
                padding: '12px 16px',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                background: '#f9fafb',
                color: '#6b7280',
                fontSize: '14px',
                textAlign: 'center',
              }}
            >
              Loaded all {creators.length} channels
            </div>
          )}
        </div>

        <aside className="channels-sidebar">
          <div className="watchlist-title" onClick={onAddChannel} style={{
            marginTop: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer'
          }}>
            <span>Your watchlist</span>
            <i className="fa-solid fa-plus" style={{ fontSize: '14px' }}></i>
          </div>

          {Object.entries(sidebarGroups.watchlists).map(
            ([name, list]) =>
              list.length > 0 && (
                <div className="watchlist-item" key={name}>
                  <div className="watchlist-name">{name}</div>
                  <div className="watchlist-meta">
                    {list.length} channels
                    <div
                      className="avatar-stack"
                      style={{ display: 'flex', paddingLeft: '8px' }}
                    >
                      {mockAvatars(list)}
                    </div>
                  </div>
                </div>
              ),
          )}

          {Object.keys(sidebarGroups.watchlists).length === 0 && (
            <div
              style={{
                padding: '1rem',
                textAlign: 'center',
                opacity: 0.5,
                fontSize: '0.8rem',
              }}
            >
              No custom watchlists yet.
            </div>
          )}
        </aside>
      </div>

      <CreatorModal
        isOpen={!!selectedCreator}
        onClose={() => setSelectedCreator(null)}
        creator={selectedCreator}
        watchlists={watchlistOptions}
        onAddToWatchlist={handleAddToWatchlist}
        onExplore={(creator) => {
          router.push(`/video?channel=${creator.id}`)
        }}
      />
    </div >
  )
}
