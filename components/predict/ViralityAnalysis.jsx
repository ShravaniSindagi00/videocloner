'use client';

export default function ViralityAnalysis({ result }) {
    if (!result) return null;

    const getScoreColor = (score) => {
        if (score >= 80) return '#10b981';
        if (score >= 60) return '#f59e0b';
        return '#ef4444';
    };

    const getScoreLabel = (score) => {
        if (score >= 80) return 'Excellent';
        if (score >= 60) return 'Good';
        return 'Needs Work';
    };

    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px'
        }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                📊 Virality Analysis
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '24px' }}>
                {/* Score Circle */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                        width: '120px',
                        height: '120px',
                        borderRadius: '50%',
                        border: `6px solid ${getScoreColor(result.score)}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#fafafa'
                    }}>
                        <div style={{ fontSize: '32px', fontWeight: '700', color: getScoreColor(result.score) }}>
                            {result.score}
                        </div>
                        <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 500 }}>
                            / 100
                        </div>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: getScoreColor(result.score), marginTop: '8px' }}>
                        {getScoreLabel(result.score)}
                    </div>
                </div>

                {/* Analysis Details */}
                <div>
                    {/* Title Analysis */}
                    {result.titleAnalysis && (
                        <div style={{ marginBottom: '16px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Title Strength
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {result.titleAnalysis.map((item, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            background: item.positive ? '#dcfce7' : '#fef3c7',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            <i
                                                className={`fa-solid ${item.positive ? 'fa-check' : 'fa-lightbulb'}`}
                                                style={{ fontSize: '9px', color: item.positive ? '#10b981' : '#f59e0b' }}
                                            ></i>
                                        </div>
                                        <span style={{ fontSize: '13px', color: '#374151' }}>{item.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Trending Topics */}
                    {result.trendingTopics && result.trendingTopics.length > 0 && (
                        <div style={{ marginBottom: '16px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                🔥 Trending Now in {result.category}
                            </div>
                            <div style={{
                                background: '#fef3c7',
                                border: '1px solid #fde68a',
                                borderRadius: '8px',
                                padding: '10px 12px',
                                fontSize: '13px',
                                color: '#92400e'
                            }}>
                                {result.trendingTopics.join(', ')}
                            </div>
                        </div>
                    )}

                    {/* Suggestions */}
                    {result.suggestions && result.suggestions.length > 0 && (
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                💡 Suggestions
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {result.suggestions.map((suggestion, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            padding: '8px 12px',
                                            background: '#f0fdf4',
                                            border: '1px solid #bbf7d0',
                                            borderRadius: '6px',
                                            fontSize: '12px',
                                            color: '#166534'
                                        }}
                                    >
                                        • {suggestion}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
