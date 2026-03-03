'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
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
import Skeleton from '@mui/material/Skeleton'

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
  const [confirmDialog, setConfirmDialog] = useState({ open: false, id: null, name: '' })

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
    setConfirmDialog({ open: true, id, name: creator?.name || 'competitor' })
  }

  const executeRemove = async (id) => {
    if (user?.id) {
      try {
        // Delete from user_creators and watchlists_data (both tables)
        const res = await fetch(`/api/creators?id=${id}&userId=${user.id}`, {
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
      {/* Only hover/pseudo-class effects — no layout here */}
      <style>{`
        .wl-btn { transition: all 0.2s ease; }
        .wl-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.12); }
        .wl-btn-ghost:hover:not(:disabled) { background: #f5f5f5 !important; }
        .wl-btn-primary:hover:not(:disabled) { box-shadow: 0 6px 16px rgba(124, 58, 237, 0.45) !important; }
        .wl-stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08) !important; }
        tr:hover td { background-color: #f9fafb; }

        .watchlist-table { width: 100%; border-collapse: collapse; min-width: 780px; }
        .channel-cell  { min-width: 220px; }
        .platform-cell { min-width: 120px; }
        .followers-cell{ min-width: 120px; }
        .velocity-cell, .engagement-cell { min-width: 130px; }
        .alerts-cell   { min-width: 80px; }
        .actions-cell  { min-width: 110px; }
      `}</style>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px' }}>
        {/* Header - Always visible */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: '32px',
          gap: '12px',
          flexWrap: 'wrap',
        }}>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
              <div style={{
                width: '38px', height: '38px', borderRadius: '10px',
                background: 'linear-gradient(135deg, rgb(91, 33, 182) 0%, rgb(124, 58, 237) 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
              }}>
                <i className="fa-solid fa-binoculars" style={{ color: 'white', fontSize: '16px' }}></i>
              </div>
              <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#111827', letterSpacing: '-0.5px', margin: 0 }}>
                Competitor Watchlist
              </h1>
            </div>
            <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, paddingLeft: '50px' }}>
              Track and compare performance against key competitors.
            </p>
          </div>
          
          {/* Buttons - Always visible */}
          <div style={{
            flex: '1 1 auto',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}>
            <button
              onClick={() => setShowActivity(!showActivity)}
              className="wl-btn wl-btn-ghost"
              style={{
                height: '42px',
                padding: '0 18px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                boxSizing: 'border-box',
                background: showActivity ? '#eff6ff' : 'white',
                border: showActivity ? '1.5px solid #bfdbfe' : '1.5px solid #e5e7eb',
                color: showActivity ? '#2563eb' : '#374151',
              }}
            >
              <i className="fa-solid fa-clock-rotate-left"></i>
              {showActivity ? 'Hide' : 'Show'} Activity
            </button>
            <button
              onClick={handleCheckNow}
              disabled={checking}
              className="wl-btn wl-btn-ghost"
              style={{
                height: '42px',
                padding: '0 18px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '10px',
                cursor: checking ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                boxSizing: 'border-box',
                background: 'white',
                border: '1.5px solid #e5e7eb',
                color: '#374151',
                opacity: checking ? 0.7 : 1,
              }}
            >
              <i className={`fa-solid ${checking ? 'fa-circle-notch fa-spin' : 'fa-rotate'}`}></i>
              {checking ? 'Checking...' : 'Check Now'}
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="wl-btn wl-btn-primary"
              style={{
                height: '42px',
                padding: '0 20px',
                fontSize: '14px',
                fontWeight: '700',
                borderRadius: '10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                boxSizing: 'border-box',
                background: 'linear-gradient(135deg, rgb(91, 33, 182) 0%, rgb(124, 58, 237) 100%)',
                color: 'white',
                border: 'none',
                boxShadow: '0 2px 8px rgba(124, 58, 237, 0.35)',
              }}
            >
              <i className="fa-solid fa-plus"></i>
              Add Competitor
            </button>
          </div>
        </div>

        {loading ? (
          <>
            {/* Stats Skeleton */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} variant="rounded" width={150} height={66} sx={{ flex: '1 1 120px', borderRadius: '12px' }} />
              ))}
            </div>
            
            {/* Table Skeleton */}
            <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
              <Skeleton variant="rectangular" width="100%" height={48} />
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} variant="rectangular" width="100%" height={72} sx={{ marginTop: '1px' }} />
              ))}
            </div>
          </>
        ) : (
          <>
        {/* Stat bar — shown when there are creators */}
        {creators.length > 0 && (
          <div style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '28px',
            flexWrap: 'wrap',
          }}>
            {[
              { icon: 'fa-solid fa-users', iconColor: '#2563eb', bg: '#eff6ff', value: creators.length, label: 'Tracked' },
              { icon: 'fa-brands fa-youtube', iconColor: '#dc2626', bg: '#fff0f0', value: creators.filter(c => c.platform === 'youtube').length, label: 'YouTube' },
              { icon: 'fa-brands fa-instagram', iconColor: '#db2777', bg: '#fdf4ff', value: creators.filter(c => c.platform === 'instagram').length, label: 'Instagram' },
              { icon: 'fa-brands fa-tiktok', iconColor: '#111827', bg: '#f3f4f6', value: creators.filter(c => c.platform === 'tiktok').length, label: 'TikTok' },
            ].map(({ icon, iconColor, bg, value, label }) => (
              <div key={label} className="wl-stat-card" style={{
                background: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '14px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                flex: '1 1 120px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                transition: 'box-shadow 0.2s',
              }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '9px',
                  background: label === 'Tracked' ? '#f3e8ff' : bg, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '15px', flexShrink: 0,
                }}>
                  <i className={icon} style={{ color: label === 'Tracked' ? '#7c3aed' : iconColor }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: '800', color: '#111827', lineHeight: 1 }}>{value}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>{label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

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
                      color: '#6d28d9',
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

        {creators.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '80px 40px',
              background: 'white',
              borderRadius: '16px',
              border: '1.5px dashed #e5e7eb',
              boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            }}
          >
            <div
              style={{
                width: '80px',
                height: '80px',
                background: 'linear-gradient(135deg, #f3e8ff, #faf5ff)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                boxShadow: '0 4px 16px rgba(124, 58, 237, 0.12)',
              }}
            >
              <i
                className="fa-solid fa-binoculars"
                style={{ fontSize: '32px', color: '#7c3aed' }}
              ></i>
            </div>
            <h3
              style={{
                fontSize: '20px',
                fontWeight: '700',
                color: '#111827',
                marginBottom: '8px',
                letterSpacing: '-0.3px',
              }}
            >
              No competitors tracked yet
            </h3>
            <p
              style={{
                fontSize: '15px',
                color: '#6b7280',
                marginBottom: '28px',
                maxWidth: '360px',
                margin: '0 auto 28px',
                lineHeight: '1.6',
              }}
            >
              Add channels to your watchlist to start comparing performance against key competitors.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => setShowAddModal(true)}
                style={{
                  padding: '11px 24px',
                  fontSize: '14px',
                  fontWeight: '700',
                  color: 'white',
                  background: 'linear-gradient(135deg, rgb(91, 33, 182) 0%, rgb(124, 58, 237) 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(124, 58, 237, 0.35)',
                }}
              >
                <i className="fa-solid fa-plus"></i>
                Add Competitor
              </button>
              <button
                onClick={() => router.push('/channels/discover')}
                style={{
                  padding: '11px 24px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#374151',
                  background: 'white',
                  border: '1.5px solid #e5e7eb',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <i className="fa-solid fa-magnifying-glass"></i>
                Discover Channels
              </button>
            </div>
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
                style={{ borderCollapse: 'separate', borderSpacing: 0 }}
              >
                <thead>
                  <tr
                    style={{
                      background: 'linear-gradient(to right, #f9fafb, #f5f7fa)',
                      borderBottom: '1px solid #e5e7eb',
                    }}
                  >
                    {[['channel-cell', 'left', 'Channel'], ['platform-cell', 'left', 'Platform'], ['followers-cell', 'left', 'Followers'], ['velocity-cell', 'left', 'Velocity (48h)'], ['engagement-cell', 'left', 'Engagement'], ['alerts-cell', 'center', 'Alerts'], ['actions-cell', 'right', 'Actions']].map(([cls, align, label]) => (
                      <th
                        key={cls}
                        className={cls}
                        style={{
                          padding: '14px 24px',
                          textAlign: align,
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#9ca3af',
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                        }}
                      >
                        {label}
                      </th>
                    ))}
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
        </>
        )}
      </div>

      <AddChannelModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddChannel={handleAddChannel}
        isAdding={addingChannel}
      />

      <ConfirmDialog
        open={confirmDialog.open}
        title={`Remove "${confirmDialog.name}" from watchlist?`}
        description="Remove this channel from your watchlist?"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        confirmColor="#ef4444"
        icon="fa-trash"
        onConfirm={() => { setConfirmDialog({ open: false, id: null, name: '' }); executeRemove(confirmDialog.id); }}
        onCancel={() => setConfirmDialog({ open: false, id: null, name: '' })}
      />
    </Layout>
  )
}
