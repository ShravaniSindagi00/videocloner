'use client';

import { formatNumber } from '@/lib/utils';
import { Analytics } from '@/lib/analytics';
import VideoCard from './VideoCard';

export default function Outliers({ videos, creators, selectedChannel, onChannelChange, onVideoClick }) {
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
      {creators.length > 1 && (
        <div className="analytics-channel-selector">
          <label><i className="fa-solid fa-filter"></i> Filter by channel:</label>
          <select 
            value={selectedChannel || ''} 
            onChange={(e) => onChannelChange(e.target.value || null)}
            className="channel-select"
          >
            <option value="">All Channels</option>
            {creators.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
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

