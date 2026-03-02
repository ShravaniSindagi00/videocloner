'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Skeleton from '@mui/material/Skeleton';
import { formatNumber, formatDate } from '@/lib/utils';

const failedImageCache = new Set();

export default function VideoCard({ video, onClick, badge, onVisible }) {
  const [imageError, setImageError] = useState(false);
  const metrics = video.metrics || { engagement: 0, multiplier: 1 };

  const multiplier = metrics.multiplier;
  const isMultiplierValid = multiplier !== undefined && multiplier !== null && !isNaN(Number(multiplier)) && video.has_content;

  const engagement = metrics.engagement;
  const isEngagementValid = engagement !== undefined && engagement !== null && !isNaN(Number(engagement)) && video.has_content;
  const engPercent = isEngagementValid ? (Number(engagement) * 100).toFixed(0) : null;

  const views = video.views;
  const isViewsValid = views !== undefined && views !== null && !isNaN(Number(views));

  const timeLabel = formatDate(video.publishedAt);

  // Get outlier classification label and color
  const getOutlierDisplay = () => {
    if (!video.outlier || video.outlier === 'normal') return null;

    const displays = {
      'viral': { text: 'Viral', color: '#10b981', bgColor: '#10b98115' },
      'boosted': { text: 'Potentially Boosted', color: '#f59e0b', bgColor: '#f59e0b15' },
      'engagement_bait': { text: 'PotentialEngagement Bait', color: '#f97316', bgColor: '#f9731615' }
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

  const isDown = isMultiplierValid && multiplier < 1;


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
          <Skeleton
            variant="rectangular"
            width="100%"
            height="100%"
            sx={{ bgcolor: '#f3f4f6' }}
            animation="wave"
          />
        ) : useStandardImg ? (
          <>
            <img
              src={video.thumbnail
                ? (video.thumbnail.includes('cloudinary.com') || video.thumbnail.includes('r2.dev') || video.thumbnail.includes('cdn.emulaince.com') ? video.thumbnail : `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}`)
                : "https://placehold.co/600x400?text=No+Thumbnail"}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
            <img
              src={video.thumbnail
                ? (video.thumbnail.includes('cloudinary.com') || video.thumbnail.includes('r2.dev') || video.thumbnail.includes('cdn.emulaince.com') ? video.thumbnail : `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}`)
                : "https://placehold.co/600x400?text=No+Thumbnail"}
              alt={video.title}
              loading="lazy"
              className="relative w-full h-full object-contain z-10"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
          </>
        ) : (
          <img
            src={thumbnail}
            alt={video.title}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={handleImageError}
          />
        )}

        {/* Platform Badge - top right */}

        <div className="platform-badge-overlay ${video.platform}">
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
          {video.has_content ? video.title : (
            <Skeleton variant="text" width="90%" animation="wave" />
          )}
        </h4>
        <div className="video-meta-line" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
          <img
            src={
              (video.platform === 'tiktok' || video.platform === 'instagram') && video.channelAvatar
                ? (video.channelAvatar.includes('cloudinary.com') || video.channelAvatar.includes('r2.dev') || video.channelAvatar.includes('cdn.emulaince.com') ? video.channelAvatar : `/api/image-proxy?url=${encodeURIComponent(video.channelAvatar)}`)
                : (video.channelAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(video.channelTitle)}&background=random`)
            }
            alt=""
            style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
            referrerPolicy="no-referrer"
          />
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ fontWeight: '600', fontSize: '13px', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {video.channelTitle}
            </span>
            {video.channelHandle && (
              <span style={{ fontSize: '11px', color: '#6b7280', marginTop: '-2px' }}>
                @{video.channelHandle.replace('@', '')}
              </span>
            )}
          </div>
          <span style={{ marginLeft: 'auto', fontSize: '12px', color: '#9ca3af' }}>
            {video.has_content ? timeLabel : (
              <Skeleton variant="text" width="40px" animation="wave" />
            )}
          </span>
        </div>

        <div className="video-stats-pills">
          <div className={`stat-pill ${isDown ? 'pill-red' : 'pill-green'}`}>
            <i
              className={`fa-solid ${isDown ? 'fa-arrow-trend-down' : 'fa-arrow-trend-up'
                }`}
            />
            {isMultiplierValid ? (
              `${multiplier}x`
            ) : (
              <Skeleton
                variant="text"
                width="24px"
                animation="wave"
                sx={{ ml: 0.5 }}
              />
            )}
          </div>

          <div className="stat-pill pill-blue">
            <i className="fa-regular fa-eye"></i> {isViewsValid ? formatNumber(views) : (
              <Skeleton variant="text" width="40px" animation="wave" sx={{ ml: 0.5 }} />
            )}
          </div>
          <div className="stat-pill pill-orange">
            <i className="fa-solid fa-sun"></i> {isEngagementValid ? `${engPercent}%` : (
              <Skeleton variant="text" width="28px" animation="wave" sx={{ ml: 0.5 }} />
            )}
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
