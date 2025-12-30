'use client';

export default function DailyIdeaCard({ idea, onSave, onDismiss }) {
    const getBadgeStyle = (prediction) => {
        switch (prediction) {
            case 'Very High': return { bg: '#dcfce7', text: '#166534', icon: 'fa-bolt' };
            case 'High': return { bg: '#fef9c3', text: '#854d0e', icon: 'fa-arrow-trend-up' };
            default: return { bg: '#eff6ff', text: '#1e40af', icon: 'fa-minus' };
        }
    };

    const badge = getBadgeStyle(idea.prediction);

    return (
        <div style={{
            background: 'white',
            borderRadius: '20px',
            border: '1px solid #f1f5f9',
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '32px',
            transition: 'all 0.2s',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}
            onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#e2e8f0';
                e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.04)';
            }}
            onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#f1f5f9';
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)';
            }}
        >
            {/* Title & Description */}
            <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#111827', margin: 0 }}>
                        {idea.title.replace('Create a video about: ', '')}
                    </h3>
                    <span style={{
                        background: badge.bg,
                        color: badge.text,
                        fontSize: '11px',
                        fontWeight: '900',
                        textTransform: 'uppercase',
                        padding: '4px 12px',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}>
                        <i className={`fa-solid ${badge.icon}`}></i>
                        {idea.prediction}
                    </span>
                </div>
                <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, fontWeight: '500' }}>
                    {idea.description}
                </p>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button
                    onClick={() => onSave(idea)}
                    style={{
                        padding: '10px 24px',
                        background: '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.2)'
                    }}
                >
                    Save
                </button>
                <button
                    onClick={() => onDismiss(idea)}
                    style={{
                        padding: '10px 14px',
                        background: '#f8fafc',
                        color: '#94a3b8',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '13px',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                    onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                >
                    <i className="fa-solid fa-xmark"></i>
                </button>
            </div>
        </div>
    );
}
