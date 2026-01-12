'use client';

import { formatNumber, determineGenre } from '@/lib/utils';
import Link from 'next/link';
import { useState, useMemo, useEffect } from 'react';
import Layout from '@/components/Layout';

export default function Channels({ onAddChannel, onRemoveChannel }) {
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [creators, setCreators] = useState([]);
  useEffect(() => {
    const fetchCreators = async () => {
      try {
        const res = await fetch('/api/creators');
        if (res.ok) {
          const data = await res.json();
          // Transform API data to match internal structure if needed
          // API: { id, name, platform, subscriber_count, avatar_url, ... }
          // Internal: { id, name, platform, subscriberCount, avatar, ... }
          const formattedCreators = data.map(c => ({
            id: c.id,
            name: c.name,
            platform: c.platform,
            subscriberCount: c.subscriber_count,
            avatar: c.avatar_url,
            description: c.description // Preserve valid fields
          }));

          setCreators(formattedCreators);
        } else {
          console.error('Failed to fetch creators');
        }
      } catch (error) {
        console.error('Error loading creators:', error);
      }
    };

    fetchCreators();
  }, []);
  // Derive genres from creators
  const hydratedCreators = useMemo(() => {
    return creators.map(c => ({
      ...c,
      genre: determineGenre(c.name, c.description || '')
    }));
  }, [creators]);

  const genres = ['All', ...new Set(hydratedCreators.map(c => c.genre))];

  const filteredCreators = selectedGenre === 'All'
    ? hydratedCreators
    : hydratedCreators.filter(c => c.genre === selectedGenre);

  // Group for Watchlist Sidebar
  const byPlatform = useMemo(() => {
    const groups = {
      'Instagram': hydratedCreators.filter(c => c.platform === 'instagram'),
      'TikTok': hydratedCreators.filter(c => c.platform === 'tiktok'),
      'YouTube': hydratedCreators.filter(c => c.platform === 'youtube'),
      // Add a smart group
      'Trending': hydratedCreators.filter(c => c.subscriberCount > 500000),
    };
    return groups;
  }, [hydratedCreators]);

  const mockAvatars = (creators) =>
    creators.slice(0, 4).map((c, i) => (
      <img
        key={c.id}
        src={c.platform === 'instagram' || c.platform === 'tiktok' ? `/api/image-proxy?url=${encodeURIComponent(c.avatar)}` : c.avatar}
        alt=""
        className="watchlist-avatar-mini"
        style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid white', marginLeft: '-8px' }}
      />
    ));

  return (
    <Layout currentView="drafts">
      <div>
        <div className="channels-header-actions" style={{ justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <Link href="/channels/discover" className="btn-discover" style={{ textDecoration: 'none' }}>
              <i className="fa-solid fa-wand-magic-sparkles"></i> Discover channels
            </Link>

            {/* Genre Filter */}
            <div className="relative">
              <select
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                  backgroundColor: 'white',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                {genres.map(g => (
                  <option key={g} value={g}>{g}</option>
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
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                  No channels found for this filter.
                </div>
              ) : filteredCreators.map(c => (
                <div onClick={() => { alert(c.name) }} key={c.id} className="card-channel-pill">
                  <div className="channel-avatar-wrapper" style={{ flexShrink: 0 }}>
                    <img
                      src={c.platform === 'instagram' || c.platform === 'tiktok' ? `/api/image-proxy?url=${encodeURIComponent(c.avatar)}` : c.avatar}
                      className="channel-avatar"
                      alt={c.name}
                      referrerPolicy="no-referrer"
                    />
                    <div className="channel-platform-icon">
                      {c.platform === 'tiktok' ? <i className="fa-brands fa-tiktok"></i> :
                        c.platform === 'instagram' ? <i className="fa-brands fa-instagram"></i> :
                          <i className="fa-brands fa-youtube"></i>}
                    </div>
                  </div>
                  <div className="channel-info">
                    <h3>{c.name}</h3>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                        {c.genre}
                      </span>
                      <p style={{ margin: 0 }}>{formatNumber(c.subscriberCount)} subs</p>
                    </div>
                  </div>
                  <button
                    className="btn-icon-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveChannel(c.id);
                    }}
                    title="Remove channel"
                    style={{ marginLeft: 'auto', border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', padding: '8px' }}
                  >
                    <i className="fa-regular fa-trash-can"></i>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <aside className="channels-sidebar">
            <div className="watchlist-title" onClick={onAddChannel} style={{ cursor: 'pointer' }}>
              Your watchlists <i className="fa-solid fa-plus"></i>
            </div>

            {Object.entries(byPlatform).map(([name, list]) => (
              list.length > 0 && (
                <div className="watchlist-item" key={name}>
                  <div className="watchlist-name">{name}</div>
                  <div className="watchlist-meta">
                    {list.length} channels
                    <div className="avatar-stack" style={{ display: 'flex', paddingLeft: '8px' }}>
                      {mockAvatars(list)}
                    </div>
                  </div>
                </div>
              )
            ))}

            <div className="watchlist-item" style={{ borderStyle: 'dashed', justifyContent: 'center', opacity: 0.6, cursor: 'pointer' }} onClick={onAddChannel}>
              <div className="watchlist-name" style={{ fontSize: '0.8rem' }}>+ Create Smart List</div>
            </div>
          </aside>
        </div>
      </div></Layout>
  );
}
