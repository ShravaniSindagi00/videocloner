'use client';

import Link from 'next/link';

import { formatNumber } from '@/lib/utils';

export default function Channels({ creators, onAddChannel, onRemoveChannel }) {
  const mockAvatars = (n) =>
    Array(n).fill(0).map((_, i) => (
      <img key={i} src={`https://ui-avatars.com/api/?background=random&color=fff&name=${i}`} alt="" />
    ));

  return (
    <div>
      <div className="channels-header-actions">
        <Link href="/channels/discover" className="btn-discover" style={{ textDecoration: 'none' }}>
          <i className="fa-solid fa-wand-magic-sparkles"></i> Discover channels
        </Link>
        <button className="btn-secondary" onClick={onAddChannel}>
          <i className="fa-solid fa-plus"></i> Add manually
        </button>
      </div>
      <div className="channels-layout">
        <div className="channels-main">
          <div className="grid-channels-pills">
            {creators.map(c => (
              <div key={c.id} className="card-channel-pill">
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
                  <p>{formatNumber(c.subscriberCount)} subscribers</p>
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
          <div className="watchlist-title">
            Your watchlists <i className="fa-solid fa-plus" style={{ cursor: 'pointer' }}></i>
          </div>
          <div className="watchlist-item">
            <div className="watchlist-name">Instagram</div>
            <div className="watchlist-meta">
              9 channels
              <div className="avatar-stack">{mockAvatars(4)}</div>
            </div>
          </div>
          <div className="watchlist-item">
            <div className="watchlist-name">Marketing & PR</div>
            <div className="watchlist-meta">
              15 channels
              <div className="avatar-stack">{mockAvatars(5)}</div>
            </div>
          </div>
          <div className="watchlist-item">
            <div className="watchlist-name">Tiktok</div>
            <div className="watchlist-meta">
              7 channels
              <div className="avatar-stack">{mockAvatars(3)}</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

