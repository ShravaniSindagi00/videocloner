'use client';

import { formatNumber } from '@/lib/utils';

export default function Channels({ creators, onAddChannel }) {
  const mockAvatars = (n) => 
    Array(n).fill(0).map((_, i) => (
      <img key={i} src={`https://ui-avatars.com/api/?background=random&color=fff&name=${i}`} alt="" />
    ));

  return (
    <div>
      <div className="channels-header-actions">
        <button className="btn-discover" onClick={onAddChannel}>
          <i className="fa-solid fa-plus"></i> Discover channels
        </button>
        <input type="text" className="search-channels" placeholder="Search and filter" />
        <button className="btn-secondary">Add new channels</button>
      </div>
      <div className="channels-layout">
        <div className="channels-main">
          <div className="grid-channels-pills">
            {creators.map(c => (
              <div key={c.id} className="card-channel-pill">
                <div className="channel-avatar-wrapper">
                  <img src={c.avatar} className="channel-avatar" alt={c.name} />
                  <div className="channel-platform-icon">
                    <i className="fa-brands fa-youtube"></i>
                  </div>
                </div>
                <div className="channel-info">
                  <h3>{c.name}</h3>
                  <p>{formatNumber(c.subscriberCount)} subscribers</p>
                </div>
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

