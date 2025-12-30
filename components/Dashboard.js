'use client';

import { useState, useEffect } from 'react';
import TrendingWidget from './TrendingWidget';

export default function Dashboard({ onNavigate, onOpenContentStudio, onOpenTemplateLibrary }) {
  const [userName, setUserName] = useState('Creator');

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user && data.user.fullname) {
            setUserName(data.user.fullname);
          }
        }
      } catch (error) {
        console.error('Failed to fetch user', error);
      }
    }
    fetchUser();
  }, []);

  return (
    <div className="welcome-container" style={{ paddingBottom: '100px' }}>
      <div className="welcome-header">
        <div style={{ fontSize: '16px', color: '#666', marginBottom: '8px' }}>👋 Hello, {userName}</div>
        <h2>What do you want to do today?</h2>
      </div>

      <div className="action-cards-row">
        <div
          className="action-card"
          onClick={() => onNavigate('channels')}
        >
          <div className="action-icon">
            <i className="fa-solid fa-user-group"></i>
          </div>
          <h3>Track your favorite channels</h3>
          <p>To learn from their success</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>

        <div
          className="action-card"
          onClick={() => onNavigate('videos')}
        >
          <div className="action-icon" style={{ color: '#22c55e' }}>
            <i className="fa-solid fa-video"></i>
          </div>
          <h3>Discover viral videos</h3>
          <p>And extract winning patterns</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>

        <div
          className="action-card"
          onClick={onOpenContentStudio}
          style={{ cursor: 'pointer' }}
        >
          <div className="action-icon" style={{ color: '#f59e0b' }}>
            <i className="fa-solid fa-wand-magic-sparkles"></i>
          </div>
          <h3>AI Content Studio</h3>
          <p>Generate multi-platform variations</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>
      </div>

      <div className="action-cards-row" style={{ marginTop: '16px' }}>
        <div
          className="action-card"
          onClick={onOpenTemplateLibrary}
          style={{ cursor: 'pointer' }}
        >
          <div className="action-icon" style={{ color: '#8b5cf6' }}>
            <i className="fa-solid fa-book"></i>
          </div>
          <h3>Template Library</h3>
          <p>15 professional post templates</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>

        <div
          className="action-card"
          onClick={() => onNavigate('drafts')}
        >
          <div className="action-icon" style={{ color: '#ec4899' }}>
            <i className="fa-solid fa-inbox"></i>
          </div>
          <h3>Draft Board</h3>
          <p>Manage ideas to calendar</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>

        <div
          className="action-card"
          onClick={() => onNavigate('calendar')}
        >
          <div className="action-icon" style={{ color: '#06b6d4' }}>
            <i className="fa-solid fa-calendar-days"></i>
          </div>
          <h3>Content Calendar</h3>
          <p>Schedule posts with holidays</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>

        <div
          className="action-card"
          onClick={() => onNavigate('trend-radar')}
        >
          <div className="action-icon" style={{ color: '#3b82f6' }}>
            <i className="fa-solid fa-radar"></i>
          </div>
          <h3>Trend Radar</h3>
          <p>Real-time niche trends</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>
      </div>

      {/* RSS Trends Widget */}
      <div style={{ marginTop: '40px', marginBottom: '40px', height: '350px' }}>
        <TrendingWidget />
      </div>
    </div>
  );
}
