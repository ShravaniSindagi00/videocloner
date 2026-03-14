'use client';

export default function VideoGridCard({ video, onClick }) {
    const seedFrom = (...values) =>
        values.join('|').split('').reduce((total, char) => total + char.charCodeAt(0), 0);
    const toScore = (seed, min, max) => min + (seed % (max - min + 1));
    const baseSeed = seedFrom(video?.id ?? '', video?.snippet?.title ?? '');
    const titleScore = toScore(baseSeed, 40, 90);
    const thumbScore = toScore(baseSeed + 17, 30, 90);
    const mockViews = 100 + (baseSeed % 900);

    // Color logic
    const getScoreColor = (s) => s >= 70 ? '#16a34a' : (s >= 50 ? '#ca8a04' : '#dc2626');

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
                    {mockViews} views • 5 days ago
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
