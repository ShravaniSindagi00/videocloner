'use client';

import Link from 'next/link';
import Image from 'next/image';
import { formatNumber, formatDate } from '@/lib/utils';

export default function VideoCard({ video }) {
  const metrics = video.metrics || { engagement: 0, multiplier: 1 };
  const engPercent = (metrics.engagement * 100).toFixed(0);
  const timeLabel = formatDate(video.publishedAt);

  // Use standard img tag for non-YouTube platforms avoiding Next.js domain config issues
  const useStandardImg = video.platform === 'tiktok' ||
    video.platform === 'instagram' ||
    video.thumbnail?.toLowerCase().includes('.heic');

  return (
    <Link href={`/video/${video.id}`} className="card-video block no-underline text-inherit">
      <div className="video-thumbnail">
        {useStandardImg ? (
          <>
            {/* Background Blur for Vertical Videos */}
            <img
              src={`/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110"
              referrerPolicy="no-referrer"
            />
            {/* Main Image - Contained */}
            <img
              src={`/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}`}
              alt={video.title}
              loading="lazy"
              className="relative w-full h-full object-contain z-10"
              referrerPolicy="no-referrer"
            />
          </>
        ) : (
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            style={{ objectFit: 'cover' }}
          />
        )}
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
        </div>
      </div>
    </Link>
  );
}
