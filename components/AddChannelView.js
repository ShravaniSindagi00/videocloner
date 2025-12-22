'use client';

import { useState } from 'react';

export default function AddChannelView({ onAddChannel, onBack }) {
  const [platform, setPlatform] = useState('youtube');
  const [handle, setHandle] = useState('');
  const [loading, setLoading] = useState(false);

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
