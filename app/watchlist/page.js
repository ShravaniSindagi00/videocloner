'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Layout from '@/components/Layout'
import useAuth from '@/hooks/useAuth'
import { Storage } from '@/lib/storage'
import { formatNumber, extractHandleFromUrl } from '@/lib/utils'
import {
  getRecentActivity,
  pollAllChannels,
} from '@/lib/competitor-monitor'
import {
  requestNotificationPermission,
  showCompetitorAlert,
  hasNotificationPermission,
} from '@/lib/notifications'
import { Analytics } from '@/lib/analytics'
import useAddChannel from '@/hooks/useAddChannel'
import AddChannelModal from '@/components/channels/AddChannelModal'

export default function WatchlistPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [creators, setCreators] = useState([])
  const [loading, setLoading] = useState(true)
  const [activity, setActivity] = useState([])
  const [showActivity, setShowActivity] = useState(false)
  const [checking, setChecking] = useState(false)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [pendingCreators, setPendingCreators] = useState([])

  const { handleAddChannel: addChannelLogic, loading: addingChannel } = useAddChannel(() => {
    setShowAddModal(false);
    fetchCreators(); // Refresh list after adding
  });

  const handleAddChannel = (platform, query) => {
    addChannelLogic(platform, query, setPendingCreators, setCreators, { addToWatchlist: true });
  };

  const fetchCreators = async () => {
    if (!user?.id) return
    try {
      // 1. Fetch watchlist entries to get the creator IDs we care about
      const watchlistRes = await fetch('/api/watchlists');
      if (!watchlistRes.ok) throw new Error('Failed to fetch watchlists');
      const watchlistData = await watchlistRes.json();

      if (!watchlistData || watchlistData.length === 0) {
        setCreators([]);
        setLoading(false);
        return;
      }

      // 2. Build a unique set of creator IDs from the watchlist
      const uniqueIds = [...new Set(watchlistData.map(item => String(item.creator_id)))];

      // 3. Fetch ONLY those creators by ID — no client-side filtering needed
      const creatorsRes = await fetch(`/api/creators?ids=${uniqueIds.join(',')}`);
      if (!creatorsRes.ok) throw new Error('Failed to fetch creators');
      const creatorsData = await creatorsRes.json();

      // 4. Format creators
      const formatted = creatorsData.map(c => ({
        id: c.id,
        name: c.name,
        platform: c.platform,
        subscriberCount: c.subscriber_count,
        avatar: c.avatar_url,
        handle: c.handle || c.name,
      }));

      setCreators(formatted);
      // Sync local storage for faster initial load next time
      Storage.set('sa_creators', formatted);

    } catch (error) {
      console.error('Error loading creators or watchlists:', error);
      // Fallback to local storage if API fails
      const saved = Storage.get('sa_creators', []);
      setCreators(saved);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    if (!authLoading) {
      if (user) {
        fetchCreators();
      } else {
        setLoading(false);
      }
    }

    loadActivity()
    setNotificationsEnabled(hasNotificationPermission())
  }, [user, authLoading])

  const loadActivity = () => {
    const recentActivity = getRecentActivity(10)
    setActivity(recentActivity)
  }

  const handleRemove = (id) => {
    const creator = creators.find((c) => c.id === id)
    toast(`Remove ${creator?.name || 'competitor'}?`, {
      description: 'Remove this channel from your watchlist?',
      action: {
        label: 'Remove',
        onClick: () => executeRemove(id),
      },
    })
  }

  const executeRemove = async (id) => {
    if (user?.id) {
      try {
        const res = await fetch(`/api/watchlists?creator_id=${id}&all=true`, {
          method: 'DELETE',
        })
        if (res.ok) {
          const updated = creators.filter((c) => c.id !== id)
          setCreators(updated)
          Storage.set('sa_creators', updated)
          toast.success('Removed from watchlist')
        } else {
          toast.error('Failed to remove from watchlist')
        }
      } catch (error) {
        console.error('Error removing channel from watchlist:', error)
        toast.error('Failed to remove from watchlist')
      }
    } else {
      const updated = creators.filter((c) => c.id !== id)
      setCreators(updated)
      Storage.set('sa_creators', updated)
      toast.success('Removed from watchlist')
    }
  }

  const handleNavigation = (view) => {
    if (view === 'channels') {
      router.push('/channels/discover')
      return
    }
    router.push(`/?view=${view}`)
  }

  // Alert toggle removed — feature not yet implemented

  const handleCheckNow = async () => {
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission()
      if (!granted) {
        toast.warning('Please enable notifications to receive alerts')
        return
      }
      setNotificationsEnabled(true)
    }

    setChecking(true)
    try {
      const results = await pollAllChannels()

      if (results.length > 0) {
        results.forEach((result) => {
          result.newVideos.forEach((video) => {
            showCompetitorAlert(result.creator, video)
          })
        })
        toast.success(`Found ${results.reduce((sum, r) => sum + r.newVideos.length, 0)} new videos!`)
      } else {
        toast.info('No new videos found')
      }

      loadActivity()
    } catch (error) {
      console.error('Error checking for updates:', error)
      toast.error('Error checking for updates')
    } finally {
      setChecking(false)
    }
  }

  const getTimeSince = (dateString) => {
    const date = new Date(dateString)
    const seconds = Math.floor((new Date() - date) / 1000)

    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  return (
    <Layout currentView="watchlist" onNavigate={handleNavigation}>
      <style jsx>{`
        /* ── Outer wrapper ── */
        .watchlist-outer {
          max-width: 1600px;
          margin: 0 auto;
          padding: 40px 32px;
        }

        /* ── Header row ── */
        .watchlist-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 32px;
          gap: 16px;
          flex-wrap: wrap;
        }

        /* ── Button group — stacked vertically, full width ── */
        .watchlist-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex-shrink: 0;
          width: 100%;
        }

        .wl-btn {
          padding: 10px 16px;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          white-space: nowrap;
          width: 100%;
        }

        .wl-btn-label { display: inline; }

        /* ── Table ── */
        .watchlist-table-scroll {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          width: 100%;
        }

        .watchlist-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 780px;
        }

        .channel-cell  { min-width: 200px; }
        .platform-cell { min-width: 120px; }
        .followers-cell{ min-width: 110px; }
        .velocity-cell,
        .engagement-cell { min-width: 120px; }
        .alerts-cell   { min-width: 80px; }
        .actions-cell  { min-width: 100px; }

        /* ── Tablet (≤ 1023 px) ── */
        @media (max-width: 1023px) {
          .watchlist-outer {
            padding: 24px 20px;
          }
        }

        /* ── Mobile (≤ 639 px) ── */
        @media (max-width: 639px) {
          .watchlist-outer {
            padding: 16px 12px;
          }
          .wl-btn {
            padding: 9px 12px;
            font-size: 13px;
          }
        }

        /* ── Very small (≤ 380 px): icon-only buttons ── */
        @media (max-width: 380px) {
          .wl-btn-label { display: none; }
          .wl-btn { padding: 9px 11px; gap: 0; }
        }
      `}</style>
      <div className="watchlist-outer">
        {/* Header */}
        <div className="watchlist-header">
          <div>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: '700',
                color: '#111827',
                marginBottom: '8px',
              }}
            >
              Competitor Watchlist
            </h1>
            <p style={{ fontSize: '15px', color: '#6b7280' }}>
              Track and compare performance against key competitors.
            </p>
          </div>
          <div className="watchlist-actions">
            <button
              onClick={() => setShowActivity(!showActivity)}
              className="wl-btn"
              style={{
                color: showActivity ? '#2563eb' : '#374151',
                background: showActivity ? '#eff6ff' : 'white',
                border: '1px solid #e5e7eb',
              }}
            >
              <i className="fa-solid fa-clock-rotate-left"></i>
              <span className="wl-btn-label">{showActivity ? 'Hide' : 'Show'} Activity</span>
            </button>
            <button
              onClick={handleCheckNow}
              disabled={checking}
              className="wl-btn"
              style={{
                color: 'white',
                background: checking ? '#9ca3af' : '#2563eb',
                border: 'none',
                cursor: checking ? 'not-allowed' : 'pointer',
              }}
            >
              <i className={`fa-solid ${checking ? 'fa-circle-notch fa-spin' : 'fa-rotate'}`}></i>
              <span className="wl-btn-label">{checking ? 'Checking...' : 'Check Now'}</span>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="wl-btn"
              style={{
                color: 'white',
                background: '#2563eb',
                border: 'none',
              }}
            >
              <i className="fa-solid fa-plus"></i>
              <span className="wl-btn-label">Add Competitor</span>
            </button>
          </div>
        </div>

        {/* Activity Timeline */}
        {showActivity && activity.length > 0 && (
          <div
            style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h3
              style={{
                fontSize: '16px',
                fontWeight: '600',
                color: '#111827',
                marginBottom: '16px',
              }}
            >
              Recent Activity
            </h3>
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {activity.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '8px',
                    background: '#f9fafb',
                    border: '1px solid #f3f4f6',
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={item.creatorAvatar}
                      alt={item.creatorName}
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '4px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '14px',
                          fontWeight: '600',
                          color: '#111827',
                        }}
                      >
                        {item.creatorName}
                      </span>
                      <span style={{ fontSize: '13px', color: '#6b7280' }}>
                        posted {getTimeSince(item.publishedAt)}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '14px',
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      {item.videoTitle}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        gap: '16px',
                        fontSize: '13px',
                        color: '#6b7280',
                      }}
                    >
                      <span>
                        <i
                          className="fa-regular fa-eye"
                          style={{ marginRight: '4px' }}
                        ></i>
                        {formatNumber(item.views)}
                      </span>
                      <span>
                        <i
                          className="fa-regular fa-heart"
                          style={{ marginRight: '4px' }}
                        ></i>
                        {formatNumber(item.likes)}
                      </span>
                    </div>
                  </div>
                  <a
                    href={
                      item.platform === 'instagram' ? `https://instagram.com/reel/${item.videoId}/` :
                        item.platform === 'tiktok' ? `https://tiktok.com/@${item.creatorHandle || item.creatorName}/video/${item.videoId}` :
                          `https://youtube.com/watch?v=${item.videoId}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '8px 16px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#2563eb',
                      background: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      alignSelf: 'center',
                    }}
                  >
                    <i className="fa-solid fa-external-link"></i>
                    View
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div
            style={{ textAlign: 'center', padding: '80px 0', color: '#6b7280' }}
          >
            <i
              className="fa-solid fa-circle-notch fa-spin"
              style={{ fontSize: '32px', marginBottom: '16px' }}
            ></i>
            <p>Syncing competitor data...</p>
          </div>
        ) : creators.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '80px 40px',
              background: '#f9fafb',
              borderRadius: '12px',
              border: '2px dashed #e5e7eb',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                background: '#f3f4f6',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <i
                className="fa-solid fa-users-viewfinder"
                style={{ fontSize: '28px', color: '#9ca3af' }}
              ></i>
            </div>
            <h3
              style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#111827',
                marginBottom: '8px',
              }}
            >
              No competitors tracked
            </h3>
            <p
              style={{
                fontSize: '14px',
                color: '#6b7280',
                marginBottom: '24px',
              }}
            >
              Add channels to your watchlist to start comparing.
            </p>
            <button
              onClick={() => router.push('/channels/discover')}
              style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#2563eb',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Find Competitors
            </button>
          </div>
        ) : (
          <div
            className="watchlist-table-wrapper"
            style={{
              background: 'white',
              borderRadius: '12px',
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
            }}
          >
            <div
              className="watchlist-table-scroll"
              style={{
                overflowX: 'auto',
                width: '100%',
              }}
            >
              <table
                className="watchlist-table"
              >
                <thead>
                  <tr
                    style={{
                      background: '#f9fafb',
                      borderBottom: '1px solid #e5e7eb',
                    }}
                  >
                    <th
                      className="channel-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Channel
                    </th>
                    <th
                      className="platform-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Platform
                    </th>
                    <th
                      className="followers-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Followers
                    </th>
                    <th
                      className="velocity-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Velocity (48h)
                    </th>
                    <th
                      className="engagement-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Engagement
                    </th>
                    <th
                      className="alerts-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'center',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Alerts
                    </th>
                    <th
                      className="actions-cell"
                      style={{
                        padding: '16px 24px',
                        textAlign: 'right',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {creators.map((creator, index) => {


                    const platformColors = {
                      youtube: { bg: '#fee2e2', text: '#dc2626' },
                      instagram: { bg: '#fce7f3', text: '#db2777' },
                      tiktok: { bg: '#f3f4f6', text: '#374151' },
                    }

                    const colors =
                      platformColors[creator.platform] || platformColors.tiktok

                    return (
                      <tr
                        key={creator.id}
                        style={{
                          borderBottom:
                            index < creators.length - 1
                              ? '1px solid #f3f4f6'
                              : 'none',
                          transition: 'background-color 0.15s',
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.backgroundColor = '#f9fafb')
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.backgroundColor = 'transparent')
                        }
                      >
                        <td className="channel-cell" style={{ padding: '20px 24px' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              minWidth: 0,
                            }}
                          >
                            <div
                              style={{
                                width: '40px',
                                height: '40px',
                                flexShrink: 0,
                              }}
                            >
                              <img
                                src={creator.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name || 'C')}&background=random&color=fff&size=88`}
                                alt={creator.name}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name || 'C')}&background=random&color=fff&size=88`;
                                }}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  display: 'block',
                                }}
                              />
                            </div>
                            <div>
                              <div
                                style={{
                                  fontSize: '14px',
                                  fontWeight: '600',
                                  color: '#111827',
                                  marginBottom: '2px',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  wordBreak: 'break-word',
                                  lineHeight: '1.3',
                                }}
                              >
                                {creator.name}
                              </div>
                              <div
                                style={{
                                  fontSize: '13px',
                                  color: '#6b7280',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {creator.handle || creator.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="platform-cell" style={{ padding: '20px 24px' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '13px',
                              fontWeight: '600',
                              background: colors.bg,
                              color: colors.text,
                              textTransform: 'capitalize',
                            }}
                          >
                            <i className={`fa-brands fa-${creator.platform}`}></i>
                            {creator.platform}
                          </span>
                        </td>
                        <td
                          className="followers-cell"
                          style={{
                            padding: '20px 24px',
                            fontSize: '14px',
                            color: '#374151',
                            fontWeight: '500',
                          }}
                        >
                          {formatNumber(creator.subscriberCount)}
                        </td>
                        <td className="velocity-cell" style={{ padding: '20px 24px' }}>
                          <span
                            title="Coming Soon — requires historical data collection"
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              background: '#f3f4f6',
                              color: '#9ca3af',
                              cursor: 'default',
                            }}
                          >
                            Coming Soon
                          </span>
                        </td>
                        <td className="engagement-cell" style={{ padding: '20px 24px' }}>
                          <span
                            title="Coming Soon — requires video data sync"
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              background: '#f3f4f6',
                              color: '#9ca3af',
                              cursor: 'default',
                            }}
                          >
                            Coming Soon
                          </span>
                        </td>
                        <td className="alerts-cell" style={{ padding: '20px 24px', textAlign: 'center' }}>
                          <button
                            disabled
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb',
                              background: '#f3f4f6',
                              color: '#9ca3af',
                              cursor: 'not-allowed',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.15s',
                              fontSize: '14px',
                              opacity: 0.6,
                            }}
                            title="Coming Soon"
                          >
                            <i className="fa-solid fa-bell-slash"></i>
                          </button>
                        </td>
                        <td className="actions-cell" style={{ padding: '20px 24px', textAlign: 'right' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: '8px',
                            }}
                          >
                            <button
                              onClick={() => {
                                router.push(
                                  `/competitor-analytics?id=${creator.id}&platform=${creator.platform}`,
                                )
                              }}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '6px',
                                border: '1px solid #e5e7eb',
                                background: 'white',
                                color: '#6b7280',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s',
                                fontSize: '14px',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#f9fafb'
                                e.currentTarget.style.color = '#111827'
                                e.currentTarget.style.borderColor = '#d1d5db'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'white'
                                e.currentTarget.style.color = '#6b7280'
                                e.currentTarget.style.borderColor = '#e5e7eb'
                              }}
                              title="View Analytics"
                            >
                              <i className="fa-solid fa-chart-line"></i>
                            </button>
                            <button
                              onClick={() => handleRemove(creator.id)}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '6px',
                                border: '1px solid #e5e7eb',
                                background: 'white',
                                color: '#9ca3af',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s',
                                fontSize: '14px',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#fee2e2'
                                e.currentTarget.style.color = '#dc2626'
                                e.currentTarget.style.borderColor = '#fca5a5'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'white'
                                e.currentTarget.style.color = '#9ca3af'
                                e.currentTarget.style.borderColor = '#e5e7eb'
                              }}
                              title="Remove from watchlist"
                            >
                              <i className="fa-solid fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <AddChannelModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddChannel={handleAddChannel}
        isAdding={addingChannel}
      />
    </Layout>
  )
}
