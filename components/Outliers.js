'use client';

import { formatNumber } from '@/lib/utils';
import { useState, useMemo } from 'react';
import { Analytics } from '@/lib/analytics';
import VideoCard from './VideoCard';

export default function Outliers({ videos, creators, selectedChannel, onChannelChange, onVideoClick, settings, onUpdateSettings }) {
  const [showConfig, setShowConfig] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview, topics, patterns
  const [classificationFilter, setClassificationFilter] = useState('all'); // all, viral, boosted, engagement_bait
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hovered, setHovered] = useState(null);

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

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    try {
      // Extract user's creator IDs from creators prop
      const creatorIds = creators.map(c => c.id);
      
      const response = await fetch('/api/outliers/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creatorIds: creatorIds, // Only analyze user's channels
          viralThreshold: settings.viralThreshold,
          viralMinViews: settings.viralMinViews
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('Stats refreshed:', result);
        // Reload page to get fresh data
        window.location.reload();
      } else {
        console.error('Failed to refresh stats');
      }
    } catch (error) {
      console.error('Error refreshing stats:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // All outlier videos (any type except normal)
  const allOutliers = videos.filter(v => 
    v.outlier && v.outlier !== 'normal' && (!selectedChannel || v.creatorId === selectedChannel)
  );

  // Count by type for classification chips
  const counts = {
    all: allOutliers.length,
    viral: allOutliers.filter(v => v.outlier === 'viral').length,
    boosted: allOutliers.filter(v => v.outlier === 'boosted').length,
    engagement_bait: allOutliers.filter(v => v.outlier === 'engagement_bait').length
  };

  // Filter by classification type for Overview tab
  const getFilteredVideos = () => {
    if (classificationFilter === 'all') return allOutliers;
    return allOutliers.filter(v => v.outlier === classificationFilter);
  };

  const filteredVideos = getFilteredVideos();
  
  // Calculate insights based on filtered videos for Overview tab
  const filteredInsights = Analytics.getOutliersInsights(filteredVideos, selectedChannel);
  
  // For pattern analysis tabs, use all outliers
  const viral = allOutliers;
  const insights = Analytics.getOutliersInsights(allOutliers, selectedChannel);
  const topicClusters = useMemo(() => Analytics.getTopicClusters(allOutliers), [allOutliers]);
  const viralPatterns = useMemo(() => Analytics.getViralPatterns(allOutliers), [allOutliers]);

  if (!allOutliers.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#666' }}>
        <i className="fa-solid fa-chart-line" style={{ fontSize: '48px', marginBottom: '20px', opacity: 0.3 }}></i>
        <h3>No Outliers Yet</h3>
        <p>Content with unusual performance patterns will appear here</p>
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
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        gap: '16px'
      }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#111827' }}>Viral Content Analysis</h2>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Understand what makes your content go viral</p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {/* Update Stats Button */}
          <button
            onClick={handleRefreshStats}
            disabled={isRefreshing}
            onMouseEnter={() => setHovered('refresh')}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
              backgroundColor: hovered === 'refresh' && !isRefreshing ? '#f9fafb' : 'white',
              color: isRefreshing ? '#9ca3af' : '#374151',
              cursor: isRefreshing ? 'not-allowed' : 'pointer',
              opacity: isRefreshing ? 0.6 : 1
            }}
          >
            <i className={`fa-solid fa-arrows-rotate ${isRefreshing ? 'fa-spin' : ''}`}></i>
            <span style={{ display: 'inline' }}>{isRefreshing ? 'Updating...' : 'Update Stats'}</span>
          </button>

          {/* Config Button */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            onMouseEnter={() => setHovered('config')}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: showConfig ? '1px solid #fcd34d' : '1px solid #d1d5db',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
              backgroundColor: showConfig ? '#fef3c7' : (hovered === 'config' ? '#f9fafb' : 'white'),
              color: showConfig ? '#92400e' : '#374151',
              cursor: 'pointer'
            }}
          >
            <i className="fa-solid fa-sliders"></i> <span style={{ display: 'inline' }}>Configure</span>
          </button>

          {/* Channel Filter */}
          {creators.length > 1 && (
            <div style={{ position: 'relative' }}>
              <select
                value={selectedChannel || ''}
                onChange={(e) => onChannelChange(e.target.value || null)}
                style={{
                  padding: '8px 12px 8px 12px',
                  paddingRight: '32px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  fontSize: '14px',
                  color: '#374151',
                  outline: 'none',
                  cursor: 'pointer'
                }}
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
        <div style={{
          marginBottom: '24px',
          backgroundColor: 'white',
          border: '1px solid #fde68a',
          borderRadius: '8px',
          padding: '20px',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          position: 'relative',
          zIndex: 20
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <h3 style={{ fontWeight: 'bold', color: '#1f2937', display: 'flex', alignItems: 'center', margin: 0 }}>
              <i className="fa-solid fa-gear" style={{ marginRight: '8px', color: '#f59e0b' }}></i>Detection Settings
            </h3>
            <button
              onClick={() => setShowConfig(false)}
              style={{ color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#4b5563'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#9ca3af'}
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px' }}>Viral Multiplier</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  name="threshold"
                  type="number"
                  step="0.1"
                  min="1.1"
                  defaultValue={settings.viralThreshold}
                  style={{
                    padding: '8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    width: '96px',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    color: '#1f2937',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.boxShadow = '0 0 0 2px #fcd34d'}
                  onBlur={(e) => e.target.style.boxShadow = 'none'}
                />
                <span style={{ fontSize: '14px', color: '#6b7280' }}>x median</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px' }}>Minimum Views</label>
              <input
                name="minViews"
                type="number"
                step="1000"
                min="0"
                defaultValue={settings.viralMinViews}
                style={{
                  padding: '8px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  width: '128px',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.boxShadow = '0 0 0 2px #fcd34d'}
                onBlur={(e) => e.target.style.boxShadow = 'none'}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', marginLeft: 'auto' }}>
              <button
                type="button"
                onClick={() => setShowConfig(false)}
                onMouseEnter={() => setHovered('cancel')}
                onMouseLeave={() => setHovered(null)}
                style={{
                  padding: '8px 16px',
                  color: '#4b5563',
                  fontSize: '14px',
                  borderRadius: '4px',
                  border: 'none',
                  background: hovered === 'cancel' ? '#f3f4f6' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                onMouseEnter={() => setHovered('apply')}
                onMouseLeave={() => setHovered(null)}
                style={{
                  padding: '8px 20px',
                  backgroundColor: hovered === 'apply' ? '#1f2937' : '#000000',
                  color: 'white',
                  borderRadius: '4px',
                  fontSize: '14px',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
              >
                <i className="fa-solid fa-check"></i> Apply
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '4px',
        marginBottom: '24px',
        backgroundColor: '#f3f4f6',
        padding: '4px',
        borderRadius: '8px',
        width: 'fit-content'
      }}>
        {[
          { id: 'overview', label: 'Overview', icon: 'fa-chart-pie' },
          { id: 'topics', label: 'Topic Analysis', icon: 'fa-tags' },
          { id: 'patterns', label: 'Viral Patterns', icon: 'fa-dna' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            onMouseEnter={() => setHovered(`tab-${tab.id}`)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.2s',
              backgroundColor: activeTab === tab.id ? 'white' : 'transparent',
              color: activeTab === tab.id ? '#111827' : (hovered === `tab-${tab.id}` ? '#111827' : '#4b5563'),
              boxShadow: activeTab === tab.id ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none'
            }}
          >
            <i className={`fa-solid ${tab.icon}`}></i>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {/* Classification Filter Chips */}
          <div style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '24px',
            flexWrap: 'wrap'
          }}>
            {[
              { id: 'all', label: 'All Outliers', icon: 'fa-layer-group', color: '#6b7280', count: counts.all },
              { id: 'viral', label: 'Organic Viral', icon: 'fa-fire', color: '#10b981', badge: '🟢', count: counts.viral },
              { id: 'boosted', label: 'Potentially Boosted', icon: 'fa-rocket', color: '#f59e0b', badge: '🟡', count: counts.boosted },
              { id: 'engagement_bait', label: 'Engagement Bait', icon: 'fa-comments', color: '#f97316', badge: '🟠', count: counts.engagement_bait }
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setClassificationFilter(filter.id)}
                onMouseEnter={() => setHovered(`filter-${filter.id}`)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  fontSize: '13px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  border: classificationFilter === filter.id ? `2px solid ${filter.color}` : '2px solid #e5e7eb',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  backgroundColor: classificationFilter === filter.id ? `${filter.color}15` : 'white',
                  color: classificationFilter === filter.id ? filter.color : '#6b7280'
                }}
              >
                {filter.badge && <span>{filter.badge}</span>}
                <i className={`fa-solid ${filter.icon}`}></i>
                {filter.label}
                <span style={{
                  background: classificationFilter === filter.id ? filter.color : '#e5e7eb',
                  color: classificationFilter === filter.id ? 'white' : '#6b7280',
                  padding: '2px 6px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: '600'
                }}>
                  {filter.count}
                </span>
              </button>
            ))}
          </div>

          {/* Summary Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '32px'
          }}>
            <div style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '24px',
                background: 'linear-gradient(135deg, #10b981, #059669)'
              }}>
                <i className="fa-solid fa-fire"></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                  {classificationFilter === 'all' ? 'Total Outliers' : 
                   classificationFilter === 'viral' ? 'Organic Viral' :
                   classificationFilter === 'boosted' ? 'Potentially Boosted' : 'Engagement Bait'}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{filteredVideos.length}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                  {classificationFilter === 'all' ? `${counts.viral + counts.boosted + counts.engagement_bait} total` : `of ${allOutliers.length} outliers`}
                </div>
              </div>
            </div>
            <div style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '24px',
                background: 'linear-gradient(135deg, #f59e0b, #d97706)'
              }}>
                <i className="fa-solid fa-bolt"></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Avg Multiplier</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{filteredInsights?.summary?.avgMultiplier || '0'}x</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>vs median performance</div>
              </div>
            </div>
            <div style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '24px',
                background: 'linear-gradient(135deg, #3b82f6, #2563eb)'
              }}>
                <i className="fa-solid fa-rocket"></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Top Grower</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{formatNumber(filteredInsights?.summary?.topGrower?.velocity || 0)}/day</div>
                <div style={{ fontSize: '12px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {filteredInsights?.summary?.topGrower?.title?.substring(0, 30) || 'N/A'}...
                </div>
              </div>
            </div>
            <div style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '24px',
                background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)'
              }}>
                <i className="fa-solid fa-trophy"></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Million Club</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{filteredInsights?.millionClub?.videos?.length || 0}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>{filteredInsights?.millionClub?.avgDays ? filteredInsights.millionClub.avgDays + ' days avg' : 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Videos Grid */}
          <div>
            <h3 style={{ marginBottom: '20px', marginTop: '32px' }}>
              <i className={`fa-solid ${
                activeTab === 'viral' ? 'fa-fire' : 
                activeTab === 'boosted' ? 'fa-rocket' : 
                activeTab === 'engagement_bait' ? 'fa-comments' : 'fa-layer-group'
              }`} style={{ 
                color: activeTab === 'viral' ? '#10b981' : 
                       activeTab === 'boosted' ? '#f59e0b' : 
                       activeTab === 'engagement_bait' ? '#f97316' : '#6b7280',
                marginRight: '8px' 
              }}></i>
              {classificationFilter === 'all' ? 'All Outliers' : 
               classificationFilter === 'viral' ? 'Organic Viral Content' : 
               classificationFilter === 'boosted' ? 'Potentially Boosted Content' : 
               'Engagement Bait Content'} ({filteredVideos.length})
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '24px'
            }}>
              {filteredVideos.map((v, index) => (
                <VideoCard 
                  key={`${v.id}-${v.platform || 'unknown'}-${index}`} 
                  video={v} 
                  onClick={onVideoClick}
                />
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
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            color: 'black'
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
                    color: 'black',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    flexShrink: 0
                  }}>
                    {i + 1}
                  </div>
                  <p style={{ fontSize: '14px', color: 'black', margin: 0, lineHeight: 1.5 }}>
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

