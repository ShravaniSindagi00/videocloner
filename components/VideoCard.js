'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatNumber, formatDate } from '@/lib/utils';

// Global cache for failed image URLs to prevent retrying
const failedImageCache = new Set();

export default function VideoCard({ video, onClick }) {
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

  // Validate thumbnail URL
  const isValidUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (trimmed === '' || trimmed === 'null' || trimmed === 'undefined') return false;
    return trimmed.startsWith('http://') || trimmed.startsWith('https://');
  };

  // Check if URL previously failed
  const urlPreviouslyFailed = failedImageCache.has(video.thumbnail);
  const hasValidThumbnail = isValidUrl(video.thumbnail) && !imageError && !urlPreviouslyFailed;
  const thumbnail = hasValidThumbnail ? video.thumbnail : null;

  // Use standard img tag for non-YouTube platforms avoiding Next.js domain config issues
  const useStandardImg = video.platform === 'tiktok' ||
    video.platform === 'instagram' ||
    video.thumbnail?.toLowerCase().includes('.heic');

  // Handle image load error
  const handleImageError = () => {
    setImageError(true);
    // Cache this URL to prevent future retry attempts
    if (video.thumbnail) {
      failedImageCache.add(video.thumbnail);
    }
  };

  return (
    <Link 
      href={`/video/${video.id}`} 
      className="card-video block no-underline text-inherit"
      onClick={onClick ? (e) => {
        if (onClick) {
          e.preventDefault();
          onClick(video);
        }
      } : undefined}
    >
      <div className="video-thumbnail">
        {!hasValidThumbnail ? (
          <div style={{
            width: '100%',
            height: '100%',
            backgroundColor: '#1f2937',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6b7280',
            gap: '8px'
          }}>
            <i className="fa-solid fa-image-slash" style={{ fontSize: '40px', color: '#4b5563' }}></i>
            <span style={{ fontSize: '12px', fontWeight: '500', textAlign: 'center' }}>
              Thumbnail Missing
            </span>
          </div>
        ) : useStandardImg ? (
          <>
            {/* Background Blur for Vertical Videos */}
            <img
              src={`/api/image-proxy?url=${encodeURIComponent(thumbnail)}`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
            {/* Main Image - Contained */}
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
          {video.platform === 'tiktok' ? <i className="fa-brands fa-tiktok"></i> :
            video.platform === 'instagram' ? <i className="fa-brands fa-instagram"></i> :
              <i className="fa-brands fa-youtube"></i>}
        </div>

      </div>

      <div className="video-info">
        <h4 className="video-title" title={video.title}>{video.title}</h4>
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
