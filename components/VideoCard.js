'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatNumber, formatDate } from '@/lib/utils';

const failedImageCache = new Set();

export default function VideoCard({ video, onClick, badge, onVisible }) {
  const [imageError, setImageError] = useState(false);
  const metrics = video.metrics || { engagement: 0, multiplier: 1 };
  const engPercent = (metrics.engagement * 100).toFixed(0);
  const timeLabel = formatDate(video.publishedAt);
  
  // Get outlier classification label and color
  const getOutlierDisplay = () => {
    if (!video.outlier || video.outlier === 'normal') return null;
    
    const displays = {
      'viral': { text: 'Viral', color: '#10b981', bgColor: '#10b98115' },
      'boosted': { text: 'Potentially Boosted', color: '#f59e0b', bgColor: '#f59e0b15' },
      'engagement_bait': { text: 'Engagement Bait', color: '#f97316', bgColor: '#f9731615' }
    };
    
    return displays[video.outlier] || null;
  };
  
  const outlierDisplay = getOutlierDisplay();

  const cardRef = useRef(null);
  const firedRef = useRef(false);

  useEffect(() => {
    if (!cardRef.current) return;
    if (!video?.id) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (firedRef.current) return;
        firedRef.current = true;

        if (typeof onVisible === 'function') onVisible();
        observer.disconnect();
      },
      { root: null, threshold: 0.25 }
    );

    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [video?.id, onVisible]);

  const isValidUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (trimmed === '' || trimmed === 'null' || trimmed === 'undefined') return false;
    return trimmed.startsWith('http://') || trimmed.startsWith('https://');
  };

  const urlPreviouslyFailed = failedImageCache.has(video.thumbnail);
  const hasValidThumbnail = isValidUrl(video.thumbnail) && !imageError && !urlPreviouslyFailed;
  const thumbnail = hasValidThumbnail ? video.thumbnail : null;

  const useStandardImg =
    video.platform === 'tiktok' ||
    video.platform === 'instagram' ||
    video.thumbnail?.toLowerCase().includes('.heic');

  const handleImageError = () => {
    setImageError(true);
    if (video.thumbnail) failedImageCache.add(video.thumbnail);
  };

  return (
    <Link
      href={`/video/${video.id}`}
      className="card-video block no-underline text-inherit"
      ref={cardRef}
      onClick={
        onClick
          ? (e) => {
              e.preventDefault();
              onClick(video);
            }
          : undefined
      }
    >
      <div className="video-thumbnail">
        {!hasValidThumbnail ? (
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#1f2937',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6b7280',
              gap: '8px'
            }}
          >
            <i
              className="fa-solid fa-image-slash"
              style={{ fontSize: '40px', color: '#4b5563' }}
            ></i>
            <span style={{ fontSize: '12px', fontWeight: '500', textAlign: 'center' }}>
              Thumbnail Missing
            </span>
          </div>
        ) : useStandardImg ? (
          <>
            <img
              src={`/api/image-proxy?url=${encodeURIComponent(thumbnail)}`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
            <img
              src={`/api/image-proxy?url=${encodeURIComponent(thumbnail)}`}
              alt={video.title}
              loading="lazy"
              className="relative w-full h-full object-contain z-10"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
          </>
        ) : (
          <Image
            src={thumbnail}
            alt={video.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            style={{ objectFit: 'cover' }}
            onError={handleImageError}
          />
        )}
        
        {/* Platform Badge - top right */}

        <div className="platform-badge-overlay">
          {video.platform === 'tiktok' ? (
            <i className="fa-brands fa-tiktok"></i>
          ) : video.platform === 'instagram' ? (
            <i className="fa-brands fa-instagram"></i>
          ) : (
            <i className="fa-brands fa-youtube"></i>
          )}
        </div>

        {badge && (
          <div
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              fontSize: '24px',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              zIndex: 10
            }}
          >
            {badge}
          </div>
        )}

      </div>

      <div className="video-info">
        <h4 className="video-title" title={video.title}>
          {video.title}
        </h4>
        <div className="video-meta-line">
          <span>@{video.channelTitle}</span>
          <span>{timeLabel}</span>
        </div>

        <div className="video-stats-pills">
          <div className="stat-pill pill-green">
            <i className="fa-solid fa-arrow-trend-up"></i> {metrics.multiplier}x
          </div>
          <div className="stat-pill pill-blue">
            <i className="fa-regular fa-eye"></i> {formatNumber(video.views)}
          </div>
          <div className="stat-pill pill-orange">
            <i className="fa-solid fa-sun"></i> {engPercent}%
          </div>
          
          {/* Outlier Classification Pill */}
          {outlierDisplay && (
            <div 
              className="stat-pill"
              style={{
                backgroundColor: outlierDisplay.bgColor,
                color: outlierDisplay.color,
                border: `1px solid ${outlierDisplay.color}40`
              }}
            >
              {outlierDisplay.text}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
