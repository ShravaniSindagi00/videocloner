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

    const channelNameStyle = {
        fontWeight: '500',
        color: '#111827',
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
          <span style={channelNameStyle}>@{video.channelTitle}</span>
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