'use client';

import { formatNumber } from '@/lib/utils';
import { useState, useMemo } from 'react';
import { Analytics } from '@/lib/analytics';
import VideoCard from './VideoCard';

export default function Outliers({ videos, creators, selectedChannel, onChannelChange, onVideoClick, settings, onUpdateSettings }) {
  const [showConfig, setShowConfig] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview, topics, patterns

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
  const insights = Analytics.getOutliersInsights(videos, selectedChannel);
  const topicClusters = useMemo(() => Analytics.getTopicClusters(videos), [videos]);
  const viralPatterns = useMemo(() => Analytics.getViralPatterns(videos), [videos]);

  if (!viral.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#666' }}>
        <i className="fa-solid fa-chart-line" style={{ fontSize: '48px', marginBottom: '20px', opacity: 0.3 }}></i>
        <h3>No Viral Content Yet</h3>
        <p>Videos that perform 3x above median views will appear here</p>
      </div>
    );
  }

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
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold m-0">Viral Content Analysis</h2>
          <p className="text-gray-500 text-sm mt-1">Understand what makes your content go viral</p>
        </div>

        <div className="flex gap-2 items-center">
          {/* Config Button */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`px-3 py-2 rounded border text-sm flex items-center gap-2 transition-colors ${showConfig ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'}`}
          >
            <i className="fa-solid fa-sliders"></i> <span className="hidden sm:inline">Configure</span>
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
            <h3 className="font-bold text-gray-800"><i className="fa-solid fa-gear mr-2 text-amber-500"></i>Detection Settings</h3>
            <button onClick={() => setShowConfig(false)} className="text-gray-400 hover:text-gray-600"><i className="fa-solid fa-xmark"></i></button>
          </div>

          <form onSubmit={handleSaveConfig} className="flex flex-wrap gap-6 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Viral Multiplier</label>
              <div className="flex items-center gap-2">
                <input
                  name="threshold"
                  type="number"
                  step="0.1"
                  min="1.1"
                  defaultValue={settings.viralThreshold}
                  className="p-2 border rounded w-24 text-sm font-bold text-gray-800 focus:ring-2 focus:ring-amber-500 outline-none"
                />
                <span className="text-sm text-gray-500">x median</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Minimum Views</label>
              <input
                name="minViews"
                type="number"
                step="1000"
                min="0"
                defaultValue={settings.viralMinViews}
                className="p-2 border rounded w-32 text-sm font-bold text-gray-800 focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>

            <div className="flex gap-3 ml-auto">
              <button type="button" onClick={() => setShowConfig(false)} className="px-4 py-2 text-gray-600 text-sm hover:bg-gray-100 rounded">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-black text-white rounded text-sm hover:bg-gray-800 flex items-center gap-2">
                <i className="fa-solid fa-check"></i> Apply
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {[
          { id: 'overview', label: 'Overview', icon: 'fa-chart-pie' },
          { id: 'topics', label: 'Topic Analysis', icon: 'fa-tags' },
          { id: 'patterns', label: 'Viral Patterns', icon: 'fa-dna' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2
              ${activeTab === tab.id
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'}`}
          >
            <i className={`fa-solid ${tab.icon}`}></i>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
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
            <h3 style={{ marginBottom: '20px', marginTop: '32px' }}>
              <i className="fa-solid fa-fire" style={{ color: '#f59e0b', marginRight: '8px' }}></i>
              All Viral Content ({viral.length})
            </h3>
            <div className="grid-videos">
              {viral.map((v, index) => (
                <VideoCard key={`${v.id}-${v.platform || 'unknown'}-${index}`} video={v} onClick={onVideoClick} />
              ))}
            </div>
          </div>
        </>
      )}

      {/* Topics Tab */}
      {activeTab === 'topics' && (
        <div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px',
            marginBottom: '32px'
          }}>
            {topicClusters.length > 0 ? topicClusters.map((cluster, idx) => (
              <div
                key={cluster.topic}
                style={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: `hsl(${(idx * 40) % 360}, 70%, 95%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: `hsl(${(idx * 40) % 360}, 70%, 45%)`,
                  fontSize: '20px',
                  flexShrink: 0
                }}>
                  <i className={`fa-solid ${cluster.icon}`}></i>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                    {cluster.topic}
                  </div>
                  <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#6b7280' }}>
                    <span><strong style={{ color: '#10b981' }}>{cluster.viralCount}</strong> viral</span>
                    <span><strong>{cluster.successRate}%</strong> success</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px' }}>
                    {formatNumber(cluster.avgViews)} avg views
                  </div>
                </div>
                <div style={{
                  background: cluster.successRate >= 20 ? '#dcfce7' : cluster.successRate >= 10 ? '#fef3c7' : '#f3f4f6',
                  color: cluster.successRate >= 20 ? '#166534' : cluster.successRate >= 10 ? '#92400e' : '#6b7280',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: '600'
                }}>
                  {cluster.successRate >= 20 ? 'Hot' : cluster.successRate >= 10 ? 'Warm' : 'Normal'}
                </div>
              </div>
            )) : (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                <i className="fa-solid fa-tags" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.3 }}></i>
                <p>Need more viral videos to detect topic patterns</p>
              </div>
            )}
          </div>

          {topicClusters.length > 0 && (
            <div style={{
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              border: '1px solid #bfdbfe',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              gap: '16px',
              alignItems: 'center'
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#3b82f6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '20px'
              }}>
                <i className="fa-solid fa-lightbulb"></i>
              </div>
              <div>
                <div style={{ fontWeight: '600', color: '#1e40af', marginBottom: '4px' }}>
                  Top Performing Topic: {topicClusters[0]?.topic}
                </div>
                <div style={{ fontSize: '14px', color: '#3b82f6' }}>
                  Content about "{topicClusters[0]?.topic}" has a {topicClusters[0]?.successRate}% viral success rate.
                  Consider creating more content in this area.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Patterns Tab */}
      {activeTab === 'patterns' && viralPatterns && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Title Patterns */}
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '24px'
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-heading" style={{ color: '#8b5cf6' }}></i>
              Title Patterns
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Avg Title Length</span>
                <span style={{ fontWeight: '600' }}>{viralPatterns.titlePatterns.avgLength} words</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Questions in Title</span>
                <span style={{ fontWeight: '600' }}>{viralPatterns.titlePatterns.questionRate}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Numbers in Title</span>
                <span style={{ fontWeight: '600' }}>{viralPatterns.titlePatterns.numberRate}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>How-To Format</span>
                <span style={{ fontWeight: '600' }}>{viralPatterns.titlePatterns.howToRate}%</span>
              </div>

              {viralPatterns.titlePatterns.topFirstWords.length > 0 && (
                <div style={{ marginTop: '8px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>Top Starting Words</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {viralPatterns.titlePatterns.topFirstWords.map((w, i) => (
                      <span key={i} style={{
                        background: '#f3f4f6',
                        padding: '4px 12px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: '500'
                      }}>
                        "{w.word}" ({w.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Timing Patterns */}
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '24px'
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-clock" style={{ color: '#10b981' }}></i>
              Timing Patterns
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Peak Hour</span>
                <span style={{ fontWeight: '600' }}>
                  {viralPatterns.timingPatterns.peakHour !== null
                    ? (viralPatterns.timingPatterns.peakHour > 12
                      ? `${viralPatterns.timingPatterns.peakHour - 12} PM`
                      : `${viralPatterns.timingPatterns.peakHour} AM`)
                    : 'N/A'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Weekend Posts</span>
                <span style={{ fontWeight: '600' }}>{viralPatterns.timingPatterns.weekendRate}%</span>
              </div>

              {/* Visual indicator for best day */}
              <div style={{
                marginTop: '16px',
                padding: '16px',
                background: viralPatterns.timingPatterns.weekendRate > 50 ? '#f0fdf4' : '#eff6ff',
                borderRadius: '8px'
              }}>
                <div style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: viralPatterns.timingPatterns.weekendRate > 50 ? '#166534' : '#1e40af',
                  marginBottom: '4px'
                }}>
                  {viralPatterns.timingPatterns.weekendRate > 50
                    ? '🎉 Weekends are your sweet spot!'
                    : '💼 Weekday posts work best for you'}
                </div>
                <div style={{ fontSize: '13px', color: '#6b7280' }}>
                  {viralPatterns.timingPatterns.weekendRate > 50
                    ? 'Your audience is most active on Saturdays and Sundays'
                    : 'Most of your viral content was posted on weekdays'}
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div style={{
            gridColumn: '1 / -1',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            borderRadius: '12px',
            padding: '24px',
            color: 'white'
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-wand-magic-sparkles" style={{ color: '#fbbf24' }}></i>
              AI Recommendations
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              {viralPatterns.recommendations.map((rec, i) => (
                <div key={i} style={{
                  background: 'rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  padding: '16px',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start'
                }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: '#fbbf24',
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    flexShrink: 0
                  }}>
                    {i + 1}
                  </div>
                  <p style={{ fontSize: '14px', color: '#e2e8f0', margin: 0, lineHeight: 1.5 }}>
                    {rec}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
