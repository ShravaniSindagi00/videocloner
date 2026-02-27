import Link from "next/link";
import { formatDate } from "@/lib/utils";

export default function Header({ video }) {
    const containerStyle = {
        marginBottom: '32px',
    };

    const titleStyle = {
        fontSize: '24px',
        fontWeight: '700',
        marginBottom: '8px',
        color: '#111827',
    };

    const metaStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        color: '#4b5563',
        fontSize: '14px',
    };

    const channelInfoStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    };

    const channelDetailsStyle = {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
    };

    const channelNameStyle = {
        fontWeight: '600',
        fontSize: '13px',
        color: '#111827',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
    };

    const channelHandleStyle = {
        fontSize: '11px',
        color: '#6b7280',
        marginTop: '-2px',
    };

    const linkStyle = {
        marginLeft: 'auto',
        color: '#7c3aed',
        fontSize: '14px',
        fontWeight: '500',
        textDecoration: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
    };

    return (
      <div style={containerStyle}>
        <h1 style={titleStyle} title={video.title}>
          {video.title.length > 80
                    ? (video.title.lastIndexOf(' ', 80) > 0 
                        ? video.title.substring(0, video.title.lastIndexOf(' ', 80)) 
                        : video.title.substring(0, 80)) + '...'
            : video.title}
        </h1>
        <div style={metaStyle}>
          <div style={channelInfoStyle}>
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
            <div style={channelDetailsStyle}>
              <span style={channelNameStyle}>
                {video.channelTitle}
              </span>
              {video.channelHandle && (
                <span style={channelHandleStyle}>
                  @{video.channelHandle.replace('@', '')}
                </span>
              )}
            </div>
          </div>
                {video.platform === 'tiktok' ? <i className="fa-brands fa-tiktok"></i> :
                    video.platform === 'instagram' ? <i className="fa-brands fa-instagram"></i> :
                        <i className="fa-brands fa-youtube" style={{ color: 'red' }}></i>}
          <span>{formatDate(video.publishedAt)}</span>
          <Link href="/video" style={linkStyle}>
            <i className="fa-solid fa-arrow-left"></i> Back
          </Link>
        </div>
      </div>
    );
}