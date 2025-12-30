'use client';

export default function VideoGridCard({ video, onClick }) {
    // Mock scores for demo
    const titleScore = Math.floor(Math.random() * (90 - 40) + 40);
    const thumbScore = Math.floor(Math.random() * (90 - 30) + 30);

    // Color logic
    const getScoreColor = (s) => s >= 70 ? '#16a34a' : (s >= 50 ? '#ca8a04' : '#dc2626');
    const getScoreBg = (s) => s >= 70 ? '#dcfce7' : (s >= 50 ? '#fef9c3' : '#fee2e2');

    return (
        <div
            onClick={() => onClick(video)}
            style={{
                background: 'white',
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
            }}
        >
            {/* Thumbnail */}
            <div style={{ position: 'relative', paddingTop: '56.25%' }}>
                <img
                    src={video.snippet?.thumbnails?.medium?.url}
                    alt={video.snippet?.title}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                    }}
                />
            </div>

            {/* Content */}
            <div style={{ padding: '16px' }}>
                <h3 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#111827',
                    marginBottom: '8px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: '1.4'
                }}>
                    {video.snippet?.title}
                </h3>

                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '16px' }}>
                    {/* Mock stats since we might not have them on this object yet */}
                    {Math.floor(Math.random() * 1000)} views • 5 days ago
                </div>

                {/* Scores */}
                <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#1f2937',
                        borderRadius: '6px',
                        padding: '4px 8px'
                    }}>
                        <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '500' }}>Title</span>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: getScoreColor(titleScore) }}>{titleScore}</span>
                    </div>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#1f2937',
                        borderRadius: '6px',
                        padding: '4px 8px'
                    }}>
                        <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '500' }}>Thumbnail</span>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: getScoreColor(thumbScore) }}>{thumbScore}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
