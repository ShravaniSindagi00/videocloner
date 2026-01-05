export default function Header({ filter, setFilter, platformIcons, platformColors }) {


    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
            <div>
                <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                    Draft Board
                </h1>
                <p style={{ fontSize: '15px', color: '#6b7280' }}>
                    Manage your content ideas from capture to calendar
                </p>
            </div>

            {/* Platform Filter */}
            <div style={{ display: 'flex', gap: '8px' }}>
                {['all', 'youtube', 'instagram', 'tiktok'].map(p => (
                    <button
                        key={p}
                        onClick={() => setFilter(p)}
                        style={{
                            padding: '10px 16px',
                            border: filter === p ? '2px solid #2563eb' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            background: filter === p ? '#eff6ff' : 'white',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '14px',
                            fontWeight: '500',
                            color: filter === p ? '#2563eb' : '#6b7280',
                            textTransform: 'capitalize'
                        }}
                    >
                        <i className={`fa-brands ${platformIcons[p]}`} style={{ color: platformColors[p] }}></i>
                        {p}
                    </button>
                ))}
            </div>
        </div>

    )
}