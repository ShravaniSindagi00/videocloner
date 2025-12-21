'use client';

import Image from 'next/image';
import { formatNumber, formatDate } from '@/lib/utils';

export default function VideoCard({ video, onClick }) {
  const engPercent = (video.metrics.engagement * 100).toFixed(0);
  const timeLabel = formatDate(video.publishedAt);
  
  // Check if thumbnail is HEIC format (not supported by Next.js Image)
  const isHeicImage = video.thumbnail?.toLowerCase().includes('.heic') || 
                       video.thumbnail?.toLowerCase().includes('tiktokcdn');

  return (
    <div className="card-video" onClick={() => onClick(video.id)}>
      <div className="video-thumbnail">
        {isHeicImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img 
            src={video.thumbnail} 
            alt={video.title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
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
          <i className="fa-brands fa-youtube"></i>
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
            <i className="fa-solid fa-arrow-trend-up"></i> {video.metrics.multiplier}x
          </div>
          <div className="stat-pill pill-blue">
            <i className="fa-regular fa-eye"></i> {formatNumber(video.views)}
          </div>
          <div className="stat-pill pill-orange">
            <i className="fa-solid fa-sun"></i> {engPercent}%
          </div>
        </div>
      </div>
    </div>
  );
}

