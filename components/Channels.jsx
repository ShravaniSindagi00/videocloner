'use client'

import { formatNumber, determineGenre } from '@/lib/utils'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useMemo, useEffect } from 'react'
import CreatorModal from './channels/CreatorModal'
import { Storage } from '@/lib/storage'
import useAuth from '@/hooks/useAuth'

export default function Channels({
  creators,
  pendingCreators = [],
  onAddChannel,
  onRemoveChannel,
}) {
  const router = useRouter()
  const [selectedGenre, setSelectedGenre] = useState('All')
  const [selectedCreator, setSelectedCreator] = useState(null)
  const { user } = useAuth()

  // Custom watchlists persistence: { "My List": ["creator_id_1", "creator_id_2"] }
  const [customAssignments, setCustomAssignments] = useState({})

  useEffect(() => {
    // Load local first for immediate UI
    const local = Storage.get('sa_custom_watchlists', {})
    setCustomAssignments(local)

    // Sync from database if user is logged in
    if (user?.id) {
      fetch('/api/watchlists')
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (data && data.length > 0) {
            // Transform DB records into customAssignments format
            const dbAssignments = {}
            data.forEach((item) => {
              if (!dbAssignments[item.watchlist_name]) {
                dbAssignments[item.watchlist_name] = []
              }
              if (
                !dbAssignments[item.watchlist_name].includes(item.creator_id)
              ) {
                dbAssignments[item.watchlist_name].push(item.creator_id)
              }
            })

            // Merge with local (prefer DB)
            const merged = { ...local, ...dbAssignments }
            setCustomAssignments(merged)
            Storage.set('sa_custom_watchlists', merged)
          }
        })
        .catch((err) => console.error('Error fetching watchlists:', err))
    }
  }, [user?.id])

  const saveAssignments = (newAssignments) => {
    setCustomAssignments(newAssignments)
    Storage.set('sa_custom_watchlists', newAssignments)
  }

  // Derive genres from creators
  const hydratedCreators = useMemo(() => {
    const allCreators = [
      ...pendingCreators.map((p) => ({ ...p, isPending: true })),
      ...creators,
    ]
    return allCreators.map((c) => ({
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
      if (
        !name ||
        name === 'null' ||
        name === 'undefined' ||
        name === '--- Create New Watchlist ---'
      )
        return

      const members = hydratedCreators.filter((c) => ids.includes(c.id))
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
        <img
          key={c.id}
          src={
            c.platform === 'instagram' || c.platform === 'tiktok'
              ? `/api/image-proxy?url=${encodeURIComponent(c.avatar)}`
              : c.avatar
          }
          alt=""
          className="watchlist-avatar-mini"
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            border: '2px solid white',
            marginLeft: '-8px',
          }}
        />
      ))

  // Extract watchlist names for the modal - ONLY user created ones
  const watchlistOptions = Object.keys(sidebarGroups.watchlists)

  const handleAddToWatchlist = async (creator, listName, isNew) => {
    const currentIds = customAssignments[listName] || []
    if (!currentIds.includes(creator.id)) {
      const newAssignments = {
        ...customAssignments,
        [listName]: [...currentIds, creator.id],
      }
      saveAssignments(newAssignments)

      // Save to database
      if (user?.id) {
        try {
          await fetch('/api/watchlists', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              platform: creator.platform,
              creator_name: creator.name,
              creator_id: creator.id,
              watchlist_name: listName,
            }),
          })
        } catch (err) {
          console.error('Error saving to database:', err)
        }
      }

      alert(`Added ${creator.name} to ${listName}`)
    } else {
      alert(`${creator.name} is already in ${listName}`)
    }
    setSelectedCreator(null)
  }

  return (
    <div>
      <div className="channels-header-actions">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Link
            href="/channels/discover"
            className="btn-discover"
            style={{ textDecoration: 'none' }}
          >
            <i className="fa-solid fa-wand-magic-sparkles"></i> Discover
            channels
          </Link>

          {/* Genre Filter */}
          <div className="relative" style={{ flex: '1', minWidth: '150px' }}>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                border: '1px solid #e5e7eb',
                backgroundColor: 'white',
                fontSize: '0.875rem',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button className="btn-secondary" onClick={onAddChannel}>
          <i className="fa-solid fa-plus"></i> Add manually
        </button>
      </div>

      <div className="channels-layout">
        <div className="channels-main">
          <div className="grid-channels-pills">
            {filteredCreators.length === 0 ? (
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
                      <img
                        src={
                          c.platform === 'instagram' || c.platform === 'tiktok'
                            ? `/api/image-proxy?url=${encodeURIComponent(c.avatar)}`
                            : c.avatar
                        }
                        className="channel-avatar"
                        alt={c.name}
                        referrerPolicy="no-referrer"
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
                          <i className="fa-brands fa-instagram"></i>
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
                          gap: '8px',
                        }}
                      >
                        {c.name}
                        {isImporting && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: '600',
                              background:
                                'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                              color: 'white',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <i
                              className="fa-solid fa-circle-notch fa-spin"
                              style={{ fontSize: '8px' }}
                            ></i>
                            {c.importedCount > 0
                              ? `${c.importedCount} videos`
                              : 'Importing...'}
                          </span>
                        )}
                        {c.isPending && (
                          <span
                            style={{
                              fontSize: '16px',
                              fontWeight: '700',
                              color: '#d97706',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginLeft: '12px',
                            }}
                          >
                            Processing
                          </span>
                        )}
                      </h3>
                      <div
                        style={{
                          display: 'flex',
                          gap: '0.5rem',
                          alignItems: 'center',
                        }}
                      >
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          {c.genre}
                        </span>
                        <p style={{ margin: 0 }}>
                          {formatNumber(c.subscriberCount)} subs
                        </p>
                      </div>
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
        </div>

        <aside className="channels-sidebar">
          <div
            className="watchlist-title"
            onClick={onAddChannel}
            style={{
              marginTop: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
            }}
          >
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
    </div>
  )
}
