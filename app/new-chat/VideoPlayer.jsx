'use client';
import { useState } from 'react';

export default function VideoPlayer({ video, useStandardImg = false }) {
  const [isHovered, setIsHovered] = useState(false);

  const isVertical =
    video.platform === 'tiktok' || video.platform === 'instagram';

  /* ---------------- Styles ---------------- */

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  };

  const playerWrapperStyle = {
    backgroundColor: 'black',
    borderRadius: 12,
    overflow: 'hidden',
    boxShadow:
      '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
    position: 'relative',
    aspectRatio: isVertical ? '8 / 15' : '16 / 9',
  };

  const overlayStyle = {
    position: 'relative',
    width: '100%',
    height: '100%',
    cursor: 'pointer',
  };

  const imageStyle = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: isHovered ? 0.6 : 0.85,
    transition: 'opacity 0.2s ease-in-out',
  };

  const centerIconStyle = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const playButtonStyle = {
    width: 64,
    height: 64,
    borderRadius: '50%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 24,
  };

  const externalBadgeStyle = {
    position: 'absolute',
    bottom: 16,
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#fff',
    fontSize: 12,
    padding: '4px 8px',
    borderRadius: 4,
  };

  /* ---------------- Helpers ---------------- */

  const openExternal = () => {
    if (video.platform === 'tiktok') {
      window.open(video.url, '_blank');
    }
  };

  const thumbnailSrc = video.thumbnail
    ? useStandardImg
      ? (video.thumbnail.includes('cloudinary.com') || video.thumbnail.includes('r2.dev') || video.thumbnail.includes('cdn.emulaince.com') ? video.thumbnail : `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}`)
      : video.thumbnail
    : '';

  /* ---------------- Render ---------------- */

  return (
    <div style={containerStyle}>
      <div style={playerWrapperStyle}>
        {/* YouTube (horizontal, playable) */}
        {video.platform === 'youtube' && (
          <iframe
            src={`https://www.youtube.com/embed/${video.id}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            frameBorder="0"
            style={{ width: '100%', height: '100%' }}
          />
        )}

        {/* Instagram (vertical, playable) */}
        {video.platform === 'instagram' && (
          <iframe
            src={`https://www.instagram.com/reel/${video.id}/embed/`}
            frameBorder="0"
            scrolling="no"
            allowFullScreen
            style={{ width: '100%', height: '100%' }}
          />
        )}

        {/* TikTok (vertical, thumbnail + external) */}
        {video.platform === 'tiktok' && (
          <div
            style={overlayStyle}
            onClick={openExternal}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {thumbnailSrc && (
              <img
                src={thumbnailSrc}
                alt="Video thumbnail"
                referrerPolicy="no-referrer"
                style={imageStyle}
              />
            )}

            <div style={centerIconStyle}>
              <div style={playButtonStyle}>▶</div>
            </div>

            <div style={externalBadgeStyle}>Open in new tab</div>
          </div>
        )}
      </div>
    </div>
  );
}
