'use client';

import { useState } from 'react';
import VideoCard from './VideoCard';

export default function Videos({ videos, onVideoClick, filters, onFilterChange, onLoadTikTok, onLoadInstagram }) {
  const [search, setSearch] = useState(filters.search || '');

  const handleSearch = (value) => {
    setSearch(value);
    onFilterChange({ ...filters, search: value });
  };

  const toggleFilter = (type, value) => {
    if (type === 'outliers') {
      onFilterChange({ ...filters, outliersOnly: !filters.outliersOnly });
    } else if (type === 'views') {
      onFilterChange({ ...filters, sort: filters.sort === 'views' ? 'date' : 'views' });
    } else if (type === 'engagement') {
      onFilterChange({ ...filters, sort: filters.sort === 'engagement' ? 'date' : 'engagement' });
    } else if (type === 'platform') {
      // Toggle logic: if already selected, unselect (set to null), otherwise select
      onFilterChange({ ...filters, platform: filters.platform === value ? null : value });
    }
  };

  const handleInstagramClick = () => {
    if (onLoadInstagram) {
      onLoadInstagram();
    }
  };

  const handleTikTokClick = () => {
    if (onLoadTikTok) {
      onLoadTikTok();
    }
  };

  return (
    <div>
      <div className="controls-header">
        <div className="search-bar-full">
          <i className="fa-solid fa-magnifying-glass" style={{ color: '#9ca3af', marginRight: '10px' }}></i>
          <input
            type="text"
            placeholder="Search for videos by topic"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <div style={{ fontSize: '12px', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', border: '1px solid #e5e7eb' }}>⌘ K</div>
        </div>

        <div className="filters-scroll-row">
          <button className="filter-chip">
            Saved filters <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <button className="filter-chip">
            Watchlist <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <button className="filter-chip active" style={{ color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe' }}>
            1 channel <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <button className="filter-chip">
            Posted date <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <div style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }}></div>
          <button
            className={`filter-chip ${filters.platform === 'tiktok' ? 'active' : ''}`}
            onClick={() => toggleFilter('platform', 'tiktok')}
          >
            <i className="fa-brands fa-tiktok"></i>
          </button>
          <button
            className={`filter-chip ${filters.platform === 'instagram' ? 'active' : ''}`}
            onClick={() => toggleFilter('platform', 'instagram')}
          >
            <i className="fa-brands fa-instagram"></i>
          </button>
          <button
            className={`filter-chip ${filters.platform === 'youtube' ? 'active' : ''}`}
            onClick={() => toggleFilter('platform', 'youtube')}
            style={{ color: filters.platform === 'youtube' ? 'white' : 'red' }}
          >
            <i className="fa-brands fa-youtube"></i>
          </button>
          <div style={{ width: '1px', background: '#e5e7eb', margin: '0 8px' }}></div>
          <button
            className={`filter-chip ${filters.outliersOnly ? 'active' : ''}`}
            onClick={() => toggleFilter('outliers')}
          >
            &gt; 1x outlier <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <button
            className={`filter-chip ${filters.sort === 'views' ? 'active' : ''}`}
            onClick={() => toggleFilter('views')}
          >
            Views <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
          <button
            className={`filter-chip ${filters.sort === 'engagement' ? 'active' : ''}`}
            onClick={() => toggleFilter('engagement')}
          >
            Engagement rate <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
          </button>
        </div>
      </div>
      <div className="grid-videos">
        {videos.map((v, index) => (
          <VideoCard key={`${v.id}-${v.platform || 'unknown'}-${index}`} video={v} onClick={onVideoClick} />
        ))}
      </div>
    </div>
  );
}

