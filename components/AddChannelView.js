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

  const handleSearch = async () => {
    if (!query.trim()) return;
    setDiscoverLoading(true);
    setHasSearched(true);
    try {
      const data = await YouTube.searchChannels(query, { order: sortOrder });
      setResults(data.channels || []);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setDiscoverLoading(false);
    }
  };

  const handleDiscoverAdd = async (channel) => {
    setAddedChannels(prev => ({ ...prev, [channel.id]: true }));
    // We add by handle/customUrl if available, else by title as fallback (though ID is ideal if supported upstream)
    await onAddChannel('youtube', channel.handle || channel.name);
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
          <div className="discover-pane">
            {!hasSearched ? (
              <div className="animate-fade-in">
                <div className="mb-6 text-center">
                  <h2 className="text-xl font-bold mb-2">Find Trending Creators</h2>
                  <p className="text-gray-500 text-sm">Search for any niche (e.g. "Tech reviewers in Dubai") to find top channels.</p>
                </div>
                <SearchForm
                  query={query}
                  setQuery={setQuery}
                  handleSearch={handleSearch}
                  loading={discoverLoading}
                />
                <div className="mt-6 flex justify-center gap-4 text-sm text-gray-500">
                  <span className="font-semibold text-gray-400 uppercase text-xs tracking-wider">Sort By:</span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="sort" checked={sortOrder === 'relevance'} onChange={() => setSortOrder('relevance')} />
                    <span>Relevance</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="sort" checked={sortOrder === 'viewCount'} onChange={() => setSortOrder('viewCount')} />
                    <span><i className="fa-solid fa-fire text-amber-500"></i> Trending</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="sort" checked={sortOrder === 'date'} onChange={() => setSortOrder('date')} />
                    <span><i className="fa-solid fa-clock text-blue-500"></i> Newest</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <div className="flex justify-between items-center mb-4">
                  <button onClick={() => setHasSearched(false)} className="text-sm text-gray-500 hover:text-black">
                    <i className="fa-solid fa-arrow-left"></i> Back to Search
                  </button>
                  <div className="text-xs font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">
                    Showing results for "{query}"
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {results.length > 0 ? results.map(channel => (
                    <div key={channel.id} className="relative">
                      <div className="absolute top-3 right-3 z-10">
                        {/* Optional extra badge logic here if needed */}
                      </div>
                      {/* We reuse ChannelCard but inject our onAdd handler */}
                      {/* Note: We need to import ChannelCard at top if not imported by SearchResults */}
                      {/* Actually SearchResults maps them. Let's inspect SearchResults usage. */}
                      {/* SearchResults maps ChannelCard internally but doesn't pass onAdd. We should update SearchResults to pass props or map here. */}
                      {/* Easier: Let's use SearchResults component if it supports it, or map here directly since we need custom add logic. */}
                      {/* Let's map directly here for full control since SearchResults was generic. */}
                    </div>
                  )) : (
                    <div className="text-center py-10 text-gray-500">No channels found.</div>
                  )}
                  {/* Retrying approach: SearchResults is cleaner. Let's Modify SearchResults to accept onAdd. */}
                  {/* OR just render here. Rendering here is safer to avoid multi-file complexity right now. */}
                  <SearchResults
                    results={results}
                    query={query}
                    setHasSearched={setHasSearched}
                    onAdd={handleDiscoverAdd}
                    addedChannels={addedChannels}
                  />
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
