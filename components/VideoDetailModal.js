'use client';

import { useState, useEffect } from 'react';
import { formatNumber, formatDate } from '@/lib/utils';

export default function VideoDetailModal({ video, creators, isOpen, onClose }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('actions');
  const [tiktokMatch, setTiktokMatch] = useState(null);

  useEffect(() => {
    if (isOpen && video && video.id) {
      fetchAnalysis(video.id);
    }
  }, [isOpen, video]);

  const fetchAnalysis = async (videoId) => {
    if (!videoId) {
      console.error('Video ID is missing');
      setAnalysis(null);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/analyze/${videoId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: video.description || '',
          platform: video.platform || 'youtube'
        })
      });
      // Check if response is ok before parsing
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Failed to fetch transcript' }));
        console.error('Analysis error:', errorData.error);
        // Set analysis to null or an error state
        setAnalysis(null);
        return;
      }

      const data = await res.json();
      console.log('Analysis response:', data);
      if (!data.error) {
        setAnalysis(data);
      } else {
        console.error('Analysis error:', data.error);
        setAnalysis(null);
      }
    } catch (e) {
      console.error('Analysis error:', e);
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !video) return null;

  const creator = creators.find(c => c.id === video.creatorId);
  const daysAgo = Math.floor((new Date() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24));
  const engPercent = (video.metrics.engagement * 100).toFixed(0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="video-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="video-detail-header">
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="video-detail-content">
          <div className="video-detail-player">
            <iframe
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed/${video.id}`}
              frameBorder="0"
              allowFullScreen
              style={{ aspectRatio: '16/9', borderRadius: '12px' }}
            />
          </div>

          <div className="video-detail-info">
            <h2 id="detail-video-title">{video.title}</h2>
            <div className="video-detail-meta">
              <span id="detail-channel-name">{video.channelTitle}</span>
              <span id="detail-video-date">{daysAgo}d ago</span>
            </div>
          </div>

          <div className="video-detail-nav">
            <button
              className={`nav-pill ${activeSection === 'actions' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('actions')}
            >
              <i className="fa-solid fa-wand-magic-sparkles"></i> Actions
            </button>
            <button
              className={`nav-pill ${activeSection === 'metrics' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('metrics')}
            >
              <i className="fa-solid fa-chart-simple"></i> Metrics
            </button>
            <button
              className={`nav-pill ${activeSection === 'description' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('description')}
            >
              <i className="fa-regular fa-file-lines"></i> Description
            </button>
            <button
              className={`nav-pill ${activeSection === 'crossplatform' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('crossplatform')}
            >
              <i className="fa-brands fa-tiktok"></i> Cross-Platform
            </button>
            <button
              className={`nav-pill ${activeSection === 'transcript' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('transcript')}
            >
              <i className="fa-solid fa-microphone"></i> Transcript
            </button>
            <button
              className={`nav-pill ${activeSection === 'hook' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('hook')}
            >
              <i className="fa-solid fa-key"></i> Hook
            </button>
            <button
              className={`nav-pill ${activeSection === 'structure' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('structure')}
            >
              <i className="fa-solid fa-layer-group"></i> Structure
            </button>
            <button
              className={`nav-pill ${activeSection === 'style' ? 'active-pill' : ''}`}
              onClick={() => setActiveSection('style')}
            >
              <i className="fa-solid fa-pen-nib"></i> Style
            </button>
          </div>

          <div className="video-detail-sections">
            {activeSection === 'actions' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-wand-magic-sparkles"></i> Actions
                </div>
                <div className="actions-buttons-row">
                  <button className="action-card-btn">
                    <div className="ac-icon"><i className="fa-solid fa-bolt"></i></div>
                    <div className="ac-text">Remix idea</div>
                  </button>
                  <button className="action-card-btn">
                    <div className="ac-icon"><i className="fa-regular fa-folder"></i></div>
                    <div className="ac-text">Add to project</div>
                  </button>
                  <button className="action-card-btn">
                    <div className="ac-icon"><i className="fa-solid fa-layer-group"></i></div>
                    <div className="ac-text">Save to vault</div>
                  </button>
                  <button className="action-card-btn">
                    <div className="ac-icon"><i className="fa-solid fa-align-left"></i></div>
                    <div className="ac-text">Create prompt</div>
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'metrics' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-chart-simple"></i> Metrics
                </div>
                <div className="metrics-rows">
                  <div className="metric-row m-green">
                    <div className="mr-label">
                      <i className="fa-solid fa-arrow-trend-up"></i> {video.metrics.multiplier}x outlier score
                    </div>
                  </div>
                  <div className="metric-row m-blue">
                    <div className="mr-content">
                      <span className="mr-val">
                        <i className="fa-regular fa-eye"></i> {formatNumber(video.views)} views
                      </span>
                    </div>
                  </div>
                  <div className="metric-row m-orange">
                    <div className="mr-label">
                      <i className="fa-solid fa-fire"></i> {engPercent}% engagement rate
                    </div>
                  </div>
                  <div className="metric-row-split">
                    <div className="metric-row m-purple" style={{ flex: 1 }}>
                      <i className="fa-regular fa-thumbs-up"></i> {formatNumber(video.likes)} likes
                    </div>
                    <div className="metric-row m-gray" style={{ flex: 1 }}>
                      <i className="fa-solid fa-user-group"></i> {creator ? formatNumber(creator.subscriberCount) : 'Unknown'} channel subscribers
                    </div>
                  </div>
                  <div className="metric-comments-row">
                    <i className="fa-regular fa-comment"></i> {formatNumber(video.comments)} comments
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'description' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-regular fa-file-lines"></i> Description
                </div>
                <div className="description-box">
                  {analysis?.analysis?.summary && (
                    <div className="summary-box">
                      {analysis.analysis.summary}
                    </div>
                  )}
                  <p>{video.description?.replace(/\n/g, '<br>') || 'No description available.'}</p>
                </div>
              </div>
            )}

            {activeSection === 'hook' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-key"></i> Hook Analysis
                </div>
                {loading ? (
                  <div className="analysis-card">
                    <div className="ac-value">
                      <i className="fa-solid fa-spinner fa-spin"></i> Analyzing...
                    </div>
                  </div>
                ) : analysis?.analysis?.hook ? (
                  <div className="analysis-card">
                    <div className="ac-field">
                      <div className="ac-label">Type</div>
                      <div className="ac-value">{analysis.analysis.hook.type}</div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Description</div>
                      <div className="ac-value">{analysis.analysis.hook.description}</div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Hook Text (First 15s)</div>
                      <div className="ac-value" style={{ fontStyle: 'italic' }}>
                        {`"${analysis.analysis.hook.text}"`}
                      </div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Justification</div>
                      <div className="ac-value">{analysis.analysis.hook.justification}</div>
                    </div>
                  </div>
                ) : (
                  <div className="analysis-card">
                    <div className="ac-value" style={{ color: '#ef4444' }}>
                      <i className="fa-solid fa-triangle-exclamation"></i> Analysis unavailable
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'structure' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-layer-group"></i> Structure Analysis
                </div>
                {loading ? (
                  <div className="analysis-card">
                    <div className="ac-value">
                      <i className="fa-solid fa-spinner fa-spin"></i> Analyzing...
                    </div>
                  </div>
                ) : analysis?.analysis?.structure ? (
                  <div className="analysis-card">
                    <div className="ac-field">
                      <div className="ac-label">Type</div>
                      <div className="ac-value">{analysis.analysis.structure.type}</div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Segments</div>
                      <div className="structure-timeline">
                        {analysis.analysis.structure.segments.map((s, i) => (
                          <div key={i} className="structure-segment">
                            <div className="structure-time">{s.time}</div>
                            <div className="structure-desc">
                              <strong>{s.type}</strong>
                              <p>{s.content.substring(0, 60)}...</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Justification</div>
                      <div className="ac-value">{analysis.analysis.structure.justification}</div>
                    </div>
                  </div>
                ) : (
                  <div className="analysis-card">
                    <div className="ac-value" style={{ color: '#ef4444' }}>
                      <i className="fa-solid fa-triangle-exclamation"></i> Analysis unavailable
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'style' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-pen-nib"></i> Style Analysis
                </div>
                {loading ? (
                  <div className="analysis-card">
                    <div className="ac-value">
                      <i className="fa-solid fa-spinner fa-spin"></i> Analyzing...
                    </div>
                  </div>
                ) : analysis?.analysis?.style ? (
                  <div className="analysis-card">
                    <div className="ac-field">
                      <div className="ac-label">Tone</div>
                      <div className="ac-value">{analysis.analysis.style.tone}</div>
                    </div>
                    <div className="ac-field">
                      <div className="ac-label">Pacing</div>
                      <div className="ac-value">{analysis.analysis.style.pacing}</div>
                    </div>
                  </div>
                ) : (
                  <div className="analysis-card">
                    <div className="ac-value" style={{ color: '#ef4444' }}>
                      <i className="fa-solid fa-triangle-exclamation"></i> Analysis unavailable
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'transcript' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-solid fa-microphone"></i> Transcript
                </div>
                <div className="description-box">
                  {loading ? (
                    <p style={{ color: '#666', fontStyle: 'italic' }}>Loading transcript...</p>
                  ) : analysis?.fullText ? (
                    <p>{analysis.fullText.substring(0, 1000)}{analysis.fullText.length > 1000 ? '...' : ''}</p>
                  ) : (
                    <p style={{ color: '#ef4444', fontStyle: 'italic' }}>
                      <i className="fa-solid fa-triangle-exclamation"></i> Transcript not available for this video. The video may not have captions enabled.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'crossplatform' && (
              <div className="detail-section">
                <div className="detail-section-header">
                  <i className="fa-brands fa-tiktok"></i> Cross-Platform Analytics
                </div>
                <div className="analysis-card" style={{ textAlign: 'center', padding: '30px' }}>
                  <i className="fa-brands fa-tiktok" style={{ fontSize: '40px', marginBottom: '15px' }}></i>
                  <p style={{ marginBottom: '15px' }}>TikTok integration coming soon</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

