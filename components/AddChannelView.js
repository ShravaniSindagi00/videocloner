import { useState } from 'react'
import posthog from 'posthog-js'
import { toast } from 'sonner'
import useCredits from '@/hooks/useCredits'

export default function AddChannelView({
  onAddChannel,
  onBack,
  isAdding,
  statusMessage,
  minimal = false,
}) {
  const { setBalance } = useCredits()
  // Discover Niche tab disabled - only Direct Link tab is active
  const [activeTab, setActiveTab] = useState('direct') // 'direct' | 'discover' (discover disabled)
  const [platform, setPlatform] = useState('youtube')
  const [handle, setHandle] = useState('')
  const [loadingLocal, setLoadingLocal] = useState(false) // local loading state

  // Discover State
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [hasSearched, setHasSearched] = useState(false)
  const [discoverLoading, setDiscoverLoading] = useState(false)
  const [sortOrder, setSortOrder] = useState('relevance')
  const [addedChannels, setAddedChannels] = useState({}) // track added IDs locally
  const [platformFilter, setPlatformFilter] = useState('all')
  const [minFollowers, setMinFollowers] = useState(0)

  // Hover states
  const [backHover, setBackHover] = useState(false)
  const [directTabHover, setDirectTabHover] = useState(false)
  const [discoverTabHover, setDiscoverTabHover] = useState(false)
  const [platformHovers, setPlatformHovers] = useState({})
  const [inputFocus, setInputFocus] = useState(false)
  const [submitButtonHover, setSubmitButtonHover] = useState(false)
  const [newSearchHover, setNewSearchHover] = useState(false)
  const [clearFilterHover, setClearFilterHover] = useState(false)
  const [platformFilterHovers, setPlatformFilterHovers] = useState({})
  const [cardHovers, setCardHovers] = useState({})
  const [addButtonHovers, setAddButtonHovers] = useState({})

  const handleSearch = async () => {
    if (!query.trim()) return
    setDiscoverLoading(true)
    setHasSearched(true)
    try {
      // Use our new internal Search API properly
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&mode=smart`,
      )
      const data = await res.json()

      if (!res.ok) {
        if (res.status === 402) {
          toast.warning(data.error || 'Insufficient tokens for search.')
        } else if (res.status === 401) {
          toast.error('Please log in to search.')
        } else {
          toast.error(data.error || 'Search failed')
        }
        setDiscoverLoading(false)
        return
      }

      setResults(data.results || [])
      if (data.newBalance !== undefined) {
        setBalance(data.newBalance)
      }

      // Track channel discovery search event
      posthog.capture('channel_discovery_search', {
        search_query: query,
        results_count: data.results?.length || 0,
      })
    } catch (err) {
      console.error('Search failed', err)
      posthog.captureException(err)
    } finally {
      setDiscoverLoading(false)
    }
  }

  const handleDiscoverAdd = async (channel) => {
    setAddedChannels((prev) => ({ ...prev, [channel.id]: true }))
    // We add by handle/customUrl if available, else by title as fallback
    await onAddChannel(
      channel.platform,
      channel.handle || channel.title || 'unknown',
    )
  }

  const platforms = [
    {
      id: 'youtube',
      name: 'YouTube Shorts',
      icon: 'fa-brands fa-youtube',
      color: '#ff0000',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      icon: 'fa-brands fa-tiktok',
      color: '#000000',
    },
    {
      id: 'instagram',
      name: 'Instagram Reels',
      icon: 'fa-brands fa-instagram',
      color: '#E1306C',
    },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!handle.trim()) return

    setLoadingLocal(true)
    try {
      await onAddChannel(platform, handle.trim())
      // Navigation back happens in parent upon success
    } catch (error) {
      console.error('Failed to add channel', error)
    } finally {
      setLoadingLocal(false)
    }
  }

  const effectiveLoading = isAdding || loadingLocal

  return (
    <div
      className="add-channel-container"
      style={{
        maxWidth: '800px',
        margin: '0 auto',
      }}
    >
      {!minimal && (
        <div className="add-channel-header">
          <button
            onClick={onBack}
            onMouseEnter={() => setBackHover(true)}
            onMouseLeave={() => setBackHover(false)}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '16px',
              color: backHover ? '#111827' : '#6b7280',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'color 0.2s',
            }}
          >
            <i className="fa-solid fa-arrow-left"></i> Back
          </button>
          <h1
            style={{
              fontSize: '24px',
              fontWeight: '600',
              color: '#111827',
              margin: '0',
            }}
          >
            Add New Channels
          </h1>
        </div>
      )}

      <div className="add-channel-card">
        {/* Tabs */}
        <div className="add-channel-tabs">
          <button
            className="add-channel-tab"
            onMouseEnter={() => setDirectTabHover(true)}
            onMouseLeave={() => setDirectTabHover(false)}
            style={{
              transition: 'all 0.2s',
              borderBottom:
                activeTab === 'direct'
                  ? '2px solid #000000'
                  : '2px solid transparent',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              color:
                activeTab === 'direct'
                  ? '#000000'
                  : directTabHover
                    ? '#374151'
                    : '#6b7280',
              background: 'none',
              cursor: 'pointer',
            }}
            onClick={() => setActiveTab('direct')}
          >
            Direct Link
          </button>
          {/* DISCOVER NICHE TAB - COMMENTED OUT */}
          {/* <button
            className="add-channel-tab"
            onMouseEnter={() => setDiscoverTabHover(true)}
            onMouseLeave={() => setDiscoverTabHover(false)}
            style={{
              transition: 'all 0.2s',
              borderBottom:
                activeTab === 'discover'
                  ? '2px solid #f59e0b'
                  : '2px solid transparent',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              color:
                activeTab === 'discover'
                  ? '#78350f'
                  : discoverTabHover
                    ? '#374151'
                    : '#6b7280',
              background: 'none',
              cursor: 'pointer',
            }}
            onClick={() => setActiveTab('discover')}
          >
            <i
              className="fa-solid fa-compass"
              style={{ marginRight: '8px' }}
            ></i>{' '}
            Discover Niche
          </button> */}
        </div>

        {activeTab === 'direct' ? (
          <form onSubmit={handleSubmit}>
            {/* Direct Form Content */}

            {/* Working State Wrapper */}
            <div
              style={{
                border: effectiveLoading
                  ? '2px solid #7c3aed'
                  : '2px solid transparent',
                borderRadius: '16px',
                padding: effectiveLoading ? '20px' : '0',
                margin: effectiveLoading ? '0 0 10px 0' : '0', // Remove negative margin
                background: effectiveLoading ? 'rgba(245, 243, 255, 0.5)' : 'transparent',
                position: 'relative',
                transition: 'all 0.3s',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
              }}
            >
              {effectiveLoading && (
                <div
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    background: '#ede9fe',
                    color: '#7c3aed',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <i className="fa-solid fa-circle-notch fa-spin"></i> Working
                </div>
              )}

              <div style={{ marginBottom: '32px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '16px',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '12px',
                  }}
                >
                  Platform
                </label>
                <div
                  className="platform-grid"
                  style={{
                    opacity: effectiveLoading ? 0.6 : 1,
                    pointerEvents: effectiveLoading ? 'none' : 'auto',
                    width: '100%',
                    maxWidth: '100%',
                  }}
                >
                  {platforms.map((p) => (
                    <div
                      key={p.id}
                      className="platform-card"
                      onMouseEnter={() =>
                        setPlatformHovers((prev) => ({ ...prev, [p.id]: true }))
                      }
                      onMouseLeave={() =>
                        setPlatformHovers((prev) => ({
                          ...prev,
                          [p.id]: false,
                        }))
                      }
                      style={{
                        border:
                          platform === p.id
                            ? '2px solid #7c3aed'
                            : '2px solid #e5e7eb',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        background:
                          platform === p.id
                            ? '#f5f3ff'
                            : platformHovers[p.id]
                              ? '#fafafa'
                              : 'white',
                        borderColor:
                          platform === p.id
                            ? '#7c3aed'
                            : platformHovers[p.id]
                              ? '#7c3aed'
                              : '#e5e7eb',
                      }}
                      onClick={() => setPlatform(p.id)}
                    >
                      <i
                        className={p.icon}
                        style={{
                          color: p.color,
                          fontSize: '24px',
                          marginBottom: '8px',
                        }}
                      ></i>
                      <span>{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '32px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '16px',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '12px',
                  }}
                >
                  Channel Handle or URL
                </label>
                <div style={{ position: 'relative' }}>
                  <i
                    className="fa-solid fa-at"
                    style={{
                      position: 'absolute',
                      left: '16px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#9ca3af',
                      zIndex: 1,
                    }}
                  ></i>
                  <input
                    type="text"
                    placeholder="Enter channel name, @username, or URL"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    onFocus={() => setInputFocus(true)}
                    onBlur={() => setInputFocus(false)}
                    autoFocus
                    disabled={effectiveLoading}
                    style={{
                      width: '100%',
                      padding: '12px 16px 12px 44px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '16px',
                      outline: 'none',
                      boxShadow: 'none',
                      transition: 'all 0.2s',
                      background: effectiveLoading ? '#f3f4f6' : 'white',
                      color: effectiveLoading ? '#6b7280' : '#111827',
                    }}
                  />
                </div>
                <p
                  style={{
                    fontSize: '14px',
                    color: '#6b7280',
                    marginTop: '8px',
                  }}
                >
                  {platform === 'youtube'
                    ? 'Enter channel name or ID.'
                    : 'Enter username without @ symbol.'}
                </p>
              </div>
            </div>

            {effectiveLoading && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  background: 'linear-gradient(135deg, #f3f0ff 0%, #ede9fe 100%)',
                  border: '1px solid #c4b5fd',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  marginBottom: '16px',
                  boxShadow: '0 2px 12px rgba(124,58,237,0.12)',
                  animation: 'fadeIn 0.3s ease',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #7c3aed, #5b21b6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 4px 12px rgba(124,58,237,0.35)',
                  }}
                >
                  <i
                    className="fa-solid fa-circle-notch fa-spin"
                    style={{ color: 'white', fontSize: '16px' }}
                  ></i>
                </div>
                <div style={{ flex: 1 }}>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '700',
                      color: '#4c1d95',
                      margin: '0 0 3px',
                      letterSpacing: '0.01em',
                    }}
                  >
                    Fetching creator details.
                  </p>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#6d28d9',
                      margin: 0,
                      opacity: 0.8,
                    }}
                  >
                    Hang tight — looking up channel info&hellip;
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexShrink: 0 }}>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        background: '#7c3aed',
                        opacity: 0.3 + i * 0.3,
                        animation: `fa-fade 1.4s ${i * 0.22}s infinite`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {!effectiveLoading && (
            <div>
              <button
                type="submit"
                disabled={effectiveLoading || !handle.trim()}
                onMouseEnter={() => setSubmitButtonHover(true)}
                onMouseLeave={() => setSubmitButtonHover(false)}
                style={{
                  width: '100%',
                  padding: '14px',
                  fontSize: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background:
                    effectiveLoading || !handle.trim()
                      ? '#9ca3af'
                      : submitButtonHover
                        ? '#6d28d9'
                        : '#5b21b6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor:
                    effectiveLoading || !handle.trim()
                      ? 'not-allowed'
                      : 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.2s',
                  boxShadow: effectiveLoading || !handle.trim()
                    ? 'none'
                    : submitButtonHover
                      ? '0 8px 20px rgba(124, 58, 237, 0.35)'
                      : '0 8px 20px rgba(124, 58, 237, 0.25)',
                  transform: submitButtonHover && !effectiveLoading && handle.trim() ? 'translateY(-2px)' : 'none',
                }}
              >
                {effectiveLoading ? (
                  <i className="fa-solid fa-spinner fa-spin"></i>
                ) : (
                  <>
                    <i className="fa-solid fa-plus"></i> Add Channel
                  </>
                )}
              </button>
            </div>
            )}
          </form>
        ) : (
          <div style={{ animation: 'fadeIn 0.3s' }}>
            {!hasSearched ? (
              <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                <div
                  style={{
                    marginBottom: '20px',
                    fontSize: '3rem',
                    color: '#3b82f6',
                  }}
                >
                  <i className="fa-solid fa-robot fa-bounce"></i>
                </div>
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    marginBottom: '8px',
                  }}
                >
                  Smart Discovery (Beta)
                </h2>
                <p
                  style={{
                    color: '#6b7280',
                    fontSize: '14px',
                    maxWidth: '400px',
                    margin: '0 auto 32px',
                  }}
                >
                  Enter a topic (e.g., "Tech Reviewers", "Vegan Chefs") and our
                  bots will scan Google, Instagram, and TikTok to find the best
                  creators for you.
                </p>

                <div className="discover-search-wrapper">
                  <input
                    type="text"
                    placeholder="e.g. funny cat videos, crypto news..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    style={{
                      width: '100%',
                      padding: '16px 24px',
                      borderRadius: '50px',
                      border: '2px solid #e5e7eb',
                      fontSize: '16px',
                      outline: 'none',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    }}
                  />
                  <button
                    onClick={handleSearch}
                    disabled={discoverLoading || !query.trim()}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '8px',
                      bottom: '8px',
                      background: '#2563eb',
                      color: 'white',
                      border: 'none',
                      borderRadius: '40px',
                      padding: '0 24px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      transition: 'transform 0.1s',
                    }}
                  >
                    {discoverLoading ? (
                      <i className="fa-solid fa-circle-notch fa-spin"></i>
                    ) : (
                      'Discover'
                    )}
                  </button>
                </div>

                {discoverLoading && (
                  <div
                    style={{
                      marginTop: '40px',
                      textAlign: 'left',
                      maxWidth: '400px',
                      margin: '40px auto',
                      fontFamily: 'monospace',
                      fontSize: '13px',
                      color: '#6b7280',
                    }}
                  >
                    <div>
                      <i
                        className="fa-solid fa-check"
                        style={{ color: '#10b981', marginRight: '8px' }}
                      ></i>{' '}
                      Initializing bot swarm...
                    </div>
                    <div
                      style={{
                        animation: 'fadeIn 0.5s 0.5s forwards',
                        opacity: 0,
                      }}
                    >
                      <i
                        className="fa-solid fa-check"
                        style={{ color: '#10b981', marginRight: '8px' }}
                      ></i>{' '}
                      Scanning Google SERPs for "{query}"...
                    </div>
                    <div
                      style={{
                        animation: 'fadeIn 0.5s 1.5s forwards',
                        opacity: 0,
                      }}
                    >
                      <i
                        className="fa-solid fa-check"
                        style={{ color: '#10b981', marginRight: '8px' }}
                      ></i>{' '}
                      Analyzing TikTok profiles...
                    </div>
                    <div
                      style={{
                        animation: 'fadeIn 0.5s 2.5s forwards',
                        opacity: 0,
                      }}
                    >
                      <i
                        className="fa-solid fa-check"
                        style={{ color: '#10b981', marginRight: '8px' }}
                      ></i>{' '}
                      Filtering by relevance...
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="discover-results-header">
                  <button
                    onClick={() => {
                      setHasSearched(false)
                      setResults([])
                    }}
                    onMouseEnter={() => setNewSearchHover(true)}
                    onMouseLeave={() => setNewSearchHover(false)}
                    style={{
                      fontSize: '14px',
                      color: newSearchHover ? '#000000' : '#6b7280',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'color 0.2s',
                    }}
                  >
                    <i className="fa-solid fa-arrow-left"></i> Start New Search
                  </button>
                  <h3 style={{ fontWeight: '700' }}>
                    Found {results.length} creators for "{query}"
                  </h3>
                </div>

                {/* Enhanced Filters Bar */}
                <div className="discover-filters">
                  <div>
                    <label
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#9ca3af',
                        textTransform: 'uppercase',
                        marginBottom: '8px',
                        display: 'block',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Platform
                    </label>
                    <div
                      style={{
                        display: 'flex',
                        gap: '6px',
                        padding: '4px',
                        background: '#f9fafb',
                        borderRadius: '8px',
                      }}
                    >
                      {['all', 'youtube', 'tiktok', 'instagram'].map((p) => (
                        <button
                          key={p}
                          onClick={() => setPlatformFilter(p)}
                          onMouseEnter={() =>
                            setPlatformFilterHovers((prev) => ({
                              ...prev,
                              [p]: true,
                            }))
                          }
                          onMouseLeave={() =>
                            setPlatformFilterHovers((prev) => ({
                              ...prev,
                              [p]: false,
                            }))
                          }
                          style={{
                            padding: '6px 16px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '700',
                            textTransform: 'capitalize',
                            transition: 'all 0.2s',
                            background:
                              platformFilter === p ? 'white' : 'transparent',
                            color:
                              platformFilter === p
                                ? '#000000'
                                : platformFilterHovers[p]
                                  ? '#4b5563'
                                  : '#9ca3af',
                            boxShadow:
                              platformFilter === p
                                ? '0 1px 2px rgba(0,0,0,0.05)'
                                : 'none',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          {p === 'all' ? 'All' : p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#9ca3af',
                        textTransform: 'uppercase',
                        marginBottom: '8px',
                        display: 'block',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Min Followers
                    </label>
                    <select
                      value={minFollowers}
                      onChange={(e) => setMinFollowers(Number(e.target.value))}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: '700',
                        background: '#f9fafb',
                        border: '1px solid transparent',
                        outline: 'none',
                        transition: 'all 0.2s',
                        cursor: 'pointer',
                      }}
                    >
                      <option value={0}>Any Followers</option>
                      <option value={10000}>10k+</option>
                      <option value={50000}>50k+</option>
                      <option value={100000}>100k+</option>
                      <option value={500000}>500k+</option>
                      <option value={1000000}>1M+</option>
                    </select>
                  </div>

                  {(platformFilter !== 'all' || minFollowers > 0) && (
                    <button
                      onClick={() => {
                        setPlatformFilter('all')
                        setMinFollowers(0)
                      }}
                      onMouseEnter={() => setClearFilterHover(true)}
                      onMouseLeave={() => setClearFilterHover(false)}
                      style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: clearFilterHover ? '#1d4ed8' : '#2563eb',
                        marginBottom: '8px',
                        transition: 'color 0.2s',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <i
                        className="fa-solid fa-rotate-left"
                        style={{ marginRight: '4px' }}
                      ></i>{' '}
                      Clear
                    </button>
                  )}

                  <div
                    style={{
                      marginLeft: 'auto',
                      display: 'flex',
                      alignItems: 'center',
                      marginBottom: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#9ca3af',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        marginRight: '12px',
                      }}
                    >
                      Sort by:
                    </span>
                    <button
                      style={{
                        fontSize: '12px',
                        fontWeight: '900',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        background: '#f9fafb',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      Followers{' '}
                      <i
                        className="fa-solid fa-arrow-down-short-wide"
                        style={{ color: '#3b82f6' }}
                      ></i>
                    </button>
                  </div>
                </div>

                <div className="discover-results-grid">
                  {results
                    .filter(
                      (c) =>
                        platformFilter === 'all' ||
                        c.platform === platformFilter,
                    )
                    .filter((c) => c.followers >= minFollowers)
                    .map((channel) => (
                      <div
                        key={channel.id}
                        onMouseEnter={() =>
                          setCardHovers((prev) => ({
                            ...prev,
                            [channel.id]: true,
                          }))
                        }
                        onMouseLeave={() =>
                          setCardHovers((prev) => ({
                            ...prev,
                            [channel.id]: false,
                          }))
                        }
                        style={{
                          padding: '16px',
                          border: '1px solid #e5e7eb',
                          borderRadius: '12px',
                          boxShadow: cardHovers[channel.id]
                            ? '0 4px 6px -1px rgba(0,0,0,0.1)'
                            : 'none',
                          transition: 'box-shadow 0.2s',
                          background: 'white',
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            fontSize: '10px',
                            fontWeight: '700',
                            background: '#eff6ff',
                            color: '#2563eb',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            border: '1px solid #dbeafe',
                            textTransform: 'uppercase',
                            letterSpacing: '-0.025em',
                          }}
                        >
                          {channel.provenance === 'google-osint'
                            ? 'Google OSINT'
                            : 'Direct API'}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            marginBottom: '12px',
                          }}
                        >
                          <img
                            src={channel.avatar}
                            alt=""
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '2px solid #f9fafb',
                            }}
                          />
                          <div>
                            <div
                              style={{
                                fontWeight: '700',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                width: '160px',
                                fontSize: '14px',
                              }}
                            >
                              {channel.title}
                            </div>
                            <div style={{ fontSize: '11px', color: '#9ca3af' }}>
                              {channel.handle?.startsWith('@')
                                ? channel.handle
                                : '@' + channel.handle}
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '12px',
                            fontSize: '12px',
                          }}
                        >
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontWeight: '700',
                              textTransform: 'capitalize',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              background:
                                channel.platform === 'tiktok'
                                  ? '#000000'
                                  : channel.platform === 'instagram'
                                    ? 'linear-gradient(to right, #a855f7, #ec4899)'
                                    : '#dc2626',
                              color: 'white',
                            }}
                          >
                            <i
                              className={`fa-brands fa-${channel.platform}`}
                            ></i>
                            {channel.platform}
                          </span>
                          <span style={{ color: '#6b7280', fontWeight: '500' }}>
                            <i
                              className="fa-solid fa-users"
                              style={{ marginRight: '4px' }}
                            ></i>
                            {channel.followers >= 1000000
                              ? (channel.followers / 1000000).toFixed(1) + 'M'
                              : channel.followers >= 1000
                                ? (channel.followers / 1000).toFixed(0) + 'k'
                                : channel.followers}
                          </span>
                        </div>
                        <p
                          style={{
                            fontSize: '12px',
                            color: '#4b5563',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            marginBottom: '16px',
                            height: '32px',
                            lineHeight: '1.5',
                          }}
                        >
                          {channel.description || 'No description available.'}
                        </p>
                        <button
                          onClick={() => handleDiscoverAdd(channel)}
                          onMouseEnter={() =>
                            setAddButtonHovers((prev) => ({
                              ...prev,
                              [channel.id]: true,
                            }))
                          }
                          onMouseLeave={() =>
                            setAddButtonHovers((prev) => ({
                              ...prev,
                              [channel.id]: false,
                            }))
                          }
                          disabled={addedChannels[channel.id]}
                          style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: '700',
                            transition: 'all 0.2s',
                            background: addedChannels[channel.id]
                              ? '#d1fae5'
                              : addButtonHovers[channel.id]
                                ? '#1d4ed8'
                                : '#2563eb',
                            color: addedChannels[channel.id]
                              ? '#065f46'
                              : 'white',
                            boxShadow: addedChannels[channel.id]
                              ? 'none'
                              : '0 1px 2px rgba(0,0,0,0.05)',
                            border: 'none',
                            cursor: addedChannels[channel.id]
                              ? 'default'
                              : 'pointer',
                          }}
                        >
                          {addedChannels[channel.id] ? (
                            <>
                              <i className="fa-solid fa-check"></i> Added To
                              Watchlist
                            </>
                          ) : (
                            <>
                              <i className="fa-solid fa-plus"></i> Add To Funnel
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
