'use client';

import { useState } from 'react';
import { YouTube } from '@/lib/youtube';
import SearchForm from './channels/discover/SearchForm';
import SearchResults from './channels/discover/SearchResults';

export default function AddChannelView({ onAddChannel, onBack }) {
  const [activeTab, setActiveTab] = useState('direct'); // 'direct' | 'discover'
  const [platform, setPlatform] = useState('youtube');
  const [handle, setHandle] = useState('');
  const [loading, setLoading] = useState(false);

  // Discover State
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [sortOrder, setSortOrder] = useState('relevance');
  const [addedChannels, setAddedChannels] = useState({}); // track added IDs locally
  const [platformFilter, setPlatformFilter] = useState('all');
  const [minFollowers, setMinFollowers] = useState(0);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setDiscoverLoading(true);
    setHasSearched(true);
    try {
      // Use our new internal Search API properly 
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&mode=smart`);
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setDiscoverLoading(false);
    }
  };

  const handleDiscoverAdd = async (channel) => {
    setAddedChannels(prev => ({ ...prev, [channel.id]: true }));
    // We add by handle/customUrl if available, else by title as fallback
    await onAddChannel(channel.platform, channel.handle || channel.title || 'unknown');
  };

  const platforms = [
    { id: 'youtube', name: 'YouTube Shorts', icon: 'fa-brands fa-youtube', color: '#ff0000' },
    { id: 'tiktok', name: 'TikTok', icon: 'fa-brands fa-tiktok', color: '#000000' },
    { id: 'instagram', name: 'Instagram Reels', icon: 'fa-brands fa-instagram', color: '#E1306C' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!handle.trim()) return;

    setLoading(true);
    try {
      await onAddChannel(platform, handle.trim());
      // Navigation back happens in parent upon success
    } catch (error) {
      console.error("Failed to add channel", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-channel-container">
      <div className="add-channel-header">
        <button onClick={onBack} className="btn-back">
          <i className="fa-solid fa-arrow-left"></i> Back
        </button>
        <h1>Add New Channels</h1>
      </div>

      <div className="add-channel-content">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            className={`pb-3 px-6 text-sm font-semibold transition-colors border-b-2 ${activeTab === 'direct' ? 'border-black text-black' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            onClick={() => setActiveTab('direct')}
          >
            Direct Link
          </button>
          <button
            className={`pb-3 px-6 text-sm font-semibold transition-colors border-b-2 ${activeTab === 'discover' ? 'border-amber-500 text-amber-900' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            onClick={() => setActiveTab('discover')}
          >
            <i className="fa-solid fa-compass mr-2"></i> Discover Niche
          </button>
        </div>

        {activeTab === 'direct' ? (
          <form onSubmit={handleSubmit} className="add-channel-form">
            {/* Direct Form Content (Unchanged) */}
            <div className="form-section">
              <label>Platform</label>
              <div className="platform-select-grid">
                {platforms.map(p => (
                  <div
                    key={p.id}
                    className={`platform-option ${platform === p.id ? 'selected' : ''}`}
                    onClick={() => setPlatform(p.id)}
                  >
                    <i className={p.icon} style={{ color: p.color, fontSize: '24px', marginBottom: '8px' }}></i>
                    <span>{p.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-section">
              <label>Channel Handle or URL</label>
              <div className="input-with-icon">
                <i className="fa-solid fa-at"></i>
                <input
                  type="text"
                  placeholder="Enter channel name, @username, or URL"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  autoFocus
                />
              </div>
              <p className="helper-text">
                {platform === 'youtube' ? "Enter channel name or ID." : "Enter username without @ symbol."}
              </p>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn-primary btn-large"
                disabled={loading || !handle.trim()}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Adding...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-plus"></i> Add Channel
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="discover-pane animate-fade-in">
            {/* Smart Discovery UI */}
            {!hasSearched ? (
              <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                <div style={{ marginBottom: '20px', fontSize: '3rem', color: '#3b82f6' }}>
                  <i className="fa-solid fa-robot fa-bounce"></i>
                </div>
                <h2 className="text-xl font-bold mb-2">Smart Discovery (Beta)</h2>
                <p className="text-gray-500 text-sm mb-8" style={{ maxWidth: '400px', margin: '0 auto 32px' }}>
                  Enter a topic (e.g., "Tech Reviewers", "Vegan Chefs") and our bots will scan Google, Instagram, and TikTok to find the best creators for you.
                </p>

                <div className="search-box-large" style={{ position: 'relative', maxWidth: '500px', margin: '0 auto' }}>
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
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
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
                      transition: 'transform 0.1s'
                    }}
                  >
                    {discoverLoading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Discover'}
                  </button>
                </div>

                {discoverLoading && (
                  <div className="loading-feed" style={{ marginTop: '40px', textAlign: 'left', maxWidth: '400px', margin: '40px auto', fontFamily: 'monospace', fontSize: '13px', color: '#6b7280' }}>
                    <div><i className="fa-solid fa-check text-green-500 mr-2"></i> Initializing bot swarm...</div>
                    <div style={{ animation: 'fadeIn 0.5s 0.5s forwards', opacity: 0 }}><i className="fa-solid fa-check text-green-500 mr-2"></i> Scanning Google SERPs for "{query}"...</div>
                    <div style={{ animation: 'fadeIn 0.5s 1.5s forwards', opacity: 0 }}><i className="fa-solid fa-check text-green-500 mr-2"></i> Analyzing TikTok profiles...</div>
                    <div style={{ animation: 'fadeIn 0.5s 2.5s forwards', opacity: 0 }}><i className="fa-solid fa-check text-green-500 mr-2"></i> Filtering by relevance...</div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <button onClick={() => { setHasSearched(false); setResults([]); }} className="text-sm text-gray-500 hover:text-black btn-ghost">
                    <i className="fa-solid fa-arrow-left"></i> Start New Search
                  </button>
                  <h3 className="font-bold">Found {results.length} creators for "{query}"</h3>
                </div>

                {/* Enhanced Filters Bar */}
                <div className="filters-bar flex flex-wrap items-end gap-6 mb-8 p-5 bg-white border border-gray-100 rounded-2xl shadow-sm">
                  <div className="filter-group">
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block tracking-widest">Platform</label>
                    <div className="flex gap-1.5 p-1 bg-gray-50 rounded-lg">
                      {['all', 'youtube', 'tiktok', 'instagram'].map(p => (
                        <button
                          key={p}
                          onClick={() => setPlatformFilter(p)}
                          className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition-all ${platformFilter === p ? 'bg-white text-black shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                          {p === 'all' ? 'All' : p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="filter-group">
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-2 block tracking-widest">Min Followers</label>
                    <select
                      value={minFollowers}
                      onChange={(e) => setMinFollowers(Number(e.target.value))}
                      className="px-4 py-2 rounded-lg text-xs font-bold bg-gray-50 border border-transparent focus:bg-white focus:border-blue-200 outline-none transition-all cursor-pointer"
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
                      onClick={() => { setPlatformFilter('all'); setMinFollowers(0); }}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 mb-2 transition-colors"
                    >
                      <i className="fa-solid fa-rotate-left mr-1"></i> Clear
                    </button>
                  )}

                  <div className="filter-group ml-auto flex items-center mb-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-3">Sort by:</span>
                    <button className="text-xs font-black flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg">
                      Followers <i className="fa-solid fa-arrow-down-short-wide text-blue-500"></i>
                    </button>
                  </div>
                </div>

                <div className="grid-results" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                  {results
                    .filter(c => platformFilter === 'all' || c.platform === platformFilter)
                    .filter(c => c.followers >= minFollowers)
                    .map(channel => (
                      <div key={channel.id} className="result-card p-4 border rounded-xl hover:shadow-md transition-shadow bg-white relative">
                        <div className="absolute top-3 right-3 text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100 uppercase tracking-tighter">
                          {channel.provenance === 'google-osint' ? 'Google OSINT' : 'Direct API'}
                        </div>
                        <div className="flex items-center gap-3 mb-3">
                          <img src={channel.avatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-gray-50" />
                          <div>
                            <div className="font-bold truncate w-40 text-sm">{channel.title}</div>
                            <div className="text-[11px] text-gray-400">{channel.handle?.startsWith('@') ? channel.handle : '@' + channel.handle}</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mb-3 text-xs">
                          <span className={`px-2 py-0.5 rounded font-bold capitalize flex items-center gap-1 ${channel.platform === 'tiktok' ? 'bg-black text-white' :
                            channel.platform === 'instagram' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' :
                              'bg-red-600 text-white'
                            }`}>
                            <i className={`fa-brands fa-${channel.platform}`}></i>
                            {channel.platform}
                          </span>
                          <span className="text-gray-500 font-medium">
                            <i className="fa-solid fa-users mr-1"></i>
                            {channel.followers >= 1000000
                              ? (channel.followers / 1000000).toFixed(1) + 'M'
                              : channel.followers >= 1000
                                ? (channel.followers / 1000).toFixed(0) + 'k'
                                : channel.followers}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2 mb-4 h-8 leading-relaxed">{channel.description || 'No description available.'}</p>
                        <button
                          onClick={() => handleDiscoverAdd(channel)}
                          className={`w-full py-2 rounded-lg text-sm font-bold transition-all ${addedChannels[channel.id] ? 'bg-green-100 text-green-700' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'}`}
                          disabled={addedChannels[channel.id]}
                        >
                          {addedChannels[channel.id] ? <><i className="fa-solid fa-check"></i> Added To Watchlist</> : <><i className="fa-solid fa-plus"></i> Add To Funnel</>}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <style jsx>{`
        .add-channel-container {
          padding: 24px;
          max-width: 800px;
          margin: 0 auto;
        }
        .add-channel-header {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 40px;
        }
        .btn-back {
          background: none;
          border: none;
          font-size: 16px;
          color: #6b7280;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .btn-back:hover {
          color: #111827;
        }
        .add-channel-header h1 {
          font-size: 24px;
          font-weight: 600;
          color: #111827;
          margin: 0;
        }
        .add-channel-content {
          background: white;
          border-radius: 12px;
          padding: 40px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .form-section {
          margin-bottom: 32px;
        }
        .form-section label {
          display: block;
          font-size: 16px;
          font-weight: 500;
          color: #374151;
          margin-bottom: 12px;
        }
        .platform-select-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        .platform-option {
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          transition: all 0.2s;
        }
        .platform-option:hover {
          border-color: #d1d5db;
          background: #f9fafb;
        }
        .platform-option.selected {
          border-color: #2563eb;
          background: #eff6ff;
        }
        .input-with-icon {
          position: relative;
        }
        .input-with-icon i {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: #9ca3af;
        }
        .input-with-icon input {
          width: 100%;
          padding: 12px 16px 12px 44px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 16px;
          outline: none;
        }
        .input-with-icon input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 2px rgba(37,99,235,0.1);
        }
        .helper-text {
          font-size: 14px;
          color: #6b7280;
          margin-top: 8px;
        }
        .btn-large {
          width: 100%;
          padding: 14px;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
      `}</style>
    </div>
  );
}
