'use client';

export function FeedVideoCard({ video, onPlay }) {
    // video object structure from YouTube API
    const thumbnail = video.snippet?.thumbnails?.medium?.url || video.thumbnail;
    const title = video.snippet?.title || video.title;
    const channel = video.snippet?.channelTitle || video.channelName;
    const views = video.statistics?.viewCount || video.views || 0;

    return (
        <div style={{
            minWidth: '280px',
            maxWidth: '280px',
            background: 'white',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
            cursor: 'pointer',
            transition: 'transform 0.2s, box-shadow 0.2s',
            flexShrink: 0
        }}
            onClick={onPlay}
            onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
            }}
            onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
            }}
        >
            <div style={{ position: 'relative', height: '157px', background: '#f3f4f6' }}>
                <img src={thumbnail} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '40px',
                    height: '40px',
                    background: 'rgba(0,0,0,0.6)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                }}>
                    <i className="fa-solid fa-play"></i>
                </div>
            </div>
            <div style={{ padding: '12px' }}>
                <h4 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#111827',
                    marginBottom: '4px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    height: '40px'
                }}>
                    {title}
                </h4>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                    {channel} • {parseInt(views).toLocaleString()} views
                </div>
            </div>
        </div>
    );
}

export function StatCard({ label, value, icon, color = '#2563eb' }) {
    return (
        <div style={{
            background: 'white',
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '16px'
        }}>
            <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                background: `${color}15`, // 15 = roughly 10% opacity hex
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: color,
                fontSize: '24px'
            }}>
                <i className={icon}></i>
            </div>
            <div>
                <div style={{ fontSize: '13px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' }}>
                    {label}
                </div>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>
                    {value}
                </div>
            </div>
        </div>
    );
}
