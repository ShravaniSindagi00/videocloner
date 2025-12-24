'use client';

import { formatNumber } from '@/lib/utils';
import { useState } from 'react';
import { Analytics } from '@/lib/analytics';
import VideoCard from './VideoCard';

export default function Outliers({ videos, creators, selectedChannel, onChannelChange, onVideoClick, settings, onUpdateSettings }) {
  const [showConfig, setShowConfig] = useState(false);

  const handleSaveConfig = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const threshold = parseFloat(formData.get('threshold'));
    const minViews = parseInt(formData.get('minViews'));

    if (onUpdateSettings) {
      onUpdateSettings({
        viralThreshold: threshold,
        viralMinViews: minViews
      });
    }
    setShowConfig(false);
  };
  const viral = videos.filter(v => v.outlier === 'viral' && (!selectedChannel || v.creatorId === selectedChannel));

  if (!viral.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#666' }}>
        <i className="fa-solid fa-chart-line" style={{ fontSize: '48px', marginBottom: '20px', opacity: 0.3 }}></i>
        <h3>No Viral Content Yet</h3>
        <p>Videos that perform 3x above median views will appear here</p>
      </div>
    );
  }

  const insights = Analytics.getOutliersInsights(videos, selectedChannel);

  if (!insights) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#666' }}>
        <i className="fa-solid fa-chart-line" style={{ fontSize: '48px', marginBottom: '20px', opacity: 0.3 }}></i>
        <h3>No Insights Available</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold m-0">Unusual Activity (Outliers)</h2>

        <div className="flex gap-2 items-center">
          {/* Config Button */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`px-3 py-2 rounded border text-sm flex items-center gap-2 transition-colors ${showConfig ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'}`}
          >
            <i className="fa-solid fa-sliders"></i> <span className="hidden sm:inline">Configure Logic</span>
          </button>

          {/* Channel Filter */}
          {creators.length > 1 && (
            <div className="relative">
              <select
                value={selectedChannel || ''}
                onChange={(e) => onChannelChange(e.target.value || null)}
                className="p-2 pl-3 pr-8 border border-gray-300 rounded bg-white text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">All Channels</option>
                {creators.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Configuration Panel */}
      {showConfig && settings && (
        <div className="mb-6 bg-white border border-amber-200 rounded-lg p-5 shadow-sm animate-fade-in relative z-20">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-bold text-gray-800"><i className="fa-solid fa-gear mr-2 text-amber-500"></i>Custom Analysis Logic</h3>
            <button onClick={() => setShowConfig(false)} className="text-gray-400 hover:text-gray-600"><i className="fa-solid fa-xmark"></i></button>
          </div>

          <form onSubmit={handleSaveConfig} className="flex flex-wrap gap-6 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Viral Multiplier Threshold</label>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    name="threshold"
                    type="number"
                    step="0.1"
                    min="1.1"
                    defaultValue={settings.viralThreshold}
                    className="p-2 border rounded w-24 text-sm font-bold text-gray-800 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
                <span className="text-sm text-gray-500 font-medium">x median views</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Default is 3.0x</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Minimum Views Required</label>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    name="minViews"
                    type="number"
                    step="1000"
                    min="0"
                    defaultValue={settings.viralMinViews}
                    className="p-2 border rounded w-32 text-sm font-bold text-gray-800 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
                <span className="text-sm text-gray-500 font-medium">views</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">To filter out low-view noise</p>
            </div>

            <div className="flex gap-3 ml-auto">
              <button type="button" onClick={() => setShowConfig(false)} className="px-4 py-2 text-gray-600 text-sm hover:bg-gray-100 rounded font-medium">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-black text-white rounded text-sm hover:bg-gray-800 font-medium shadow-sm flex items-center gap-2">
                <i className="fa-solid fa-check"></i> Apply Changes
              </button>
            </div>
          </form>
          <div className="mt-4 pt-3 border-t border-amber-100 flex items-start gap-2 text-xs text-amber-700 bg-amber-50 p-2 rounded">
            <i className="fa-solid fa-circle-info mt-0.5"></i>
            <span>
              Videos will be marked as <strong>Viral/Outlier</strong> if they have at least <strong>{settings.viralThreshold}x</strong> the channel's median views
              and more than <strong>{parseInt(settings.viralMinViews).toLocaleString()}</strong> views.
            </span>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="outliers-summary-grid">
        <div className="outlier-stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
            <i className="fa-solid fa-fire"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Viral Content</div>
            <div className="stat-value">{insights.summary.totalViral}</div>
            <div className="stat-meta">{insights.summary.successRate}% success rate</div>
          </div>
        </div>
        <div className="outlier-stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
            <i className="fa-solid fa-bolt"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Avg Multiplier</div>
            <div className="stat-value">{insights.summary.avgMultiplier}x</div>
            <div className="stat-meta">vs median performance</div>
          </div>
        </div>
        <div className="outlier-stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}>
            <i className="fa-solid fa-rocket"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Top Grower</div>
            <div className="stat-value">{formatNumber(insights.summary.topGrower?.velocity || 0)}/day</div>
            <div className="stat-meta" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {insights.summary.topGrower?.title?.substring(0, 30) || 'N/A'}...
            </div>
          </div>
        </div>
        <div className="outlier-stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' }}>
            <i className="fa-solid fa-trophy"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Million Club</div>
            <div className="stat-value">{insights.millionClub.videos.length}</div>
            <div className="stat-meta">{insights.millionClub.avgDays ? insights.millionClub.avgDays + ' days avg' : 'N/A'}</div>
          </div>
        </div>
      </div>

      {/* Viral Videos Grid */}
      <div>
        <h3 style={{ marginBottom: '20px' }}>All Viral Content ({viral.length})</h3>
        <div className="grid-videos">
          {viral.map((v, index) => (
            <VideoCard key={`${v.id}-${v.platform || 'unknown'}-${index}`} video={v} onClick={onVideoClick} />
          ))}
        </div>
      </div>
    </div>
  );
}

