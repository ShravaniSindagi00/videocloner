'use client';

export default function TitleSuggestionCard({ video }) {
    if (!video) return null;

    const currentTitle = video.snippet?.title;
    // Mock suggestion for now - in real app, fetch from Gemini/API
    const suggestedTitle = "Linear Regression to Predict Student Scores? Here's How";

    return (
        <div style={{
            background: 'white',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            padding: '24px',
            marginBottom: '24px',
            color: '#1e293b'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Title Suggestion</h3>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>• 1h ago</span>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <i className="fa-regular fa-message" style={{ color: '#94a3b8', cursor: 'pointer' }}></i>
                    <i className="fa-solid fa-xmark" style={{ color: '#94a3b8', cursor: 'pointer' }}></i>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                {/* Left: Video */}
                <div style={{ width: '280px', flexShrink: 0 }}>
                    <img
                        src={video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url}
                        alt={currentTitle}
                        style={{ width: '100%', borderRadius: '12px', objectFit: 'cover', aspectRatio: '16/9' }}
                    />
                </div>

                {/* Right: Titles */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Current */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            background: '#fee2e2',
                            color: '#ef4444',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '700'
                        }}>
                            65
                        </div>
                        <div style={{ color: '#334155', fontSize: '14px', fontWeight: '500' }}>
                            {currentTitle}
                        </div>
                    </div>

                    {/* Arrow Divider */}
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <i className="fa-solid fa-arrow-down" style={{ color: '#cbd5e1', fontSize: '14px' }}></i>
                    </div>

                    {/* Suggestion */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            background: '#dcfce7',
                            color: '#16a34a',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '700'
                        }}>
                            83
                        </div>
                        <div style={{ color: '#0f172a', fontSize: '14px', fontWeight: '500', flex: 1 }}>
                            {suggestedTitle}
                        </div>
                        <i className="fa-solid fa-pen" style={{ color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}></i>
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                <button style={{
                    flex: 1,
                    background: '#f1f5f9',
                    border: 'none',
                    color: '#475569',
                    padding: '12px',
                    borderRadius: '99px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                }}>
                    <i className="fa-solid fa-rotate"></i> Regenerate
                </button>

                <button style={{
                    flex: 1,
                    background: '#2563eb',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '99px',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: 'pointer'
                }}>
                    Apply Title
                </button>
            </div>
        </div>
    );
}
