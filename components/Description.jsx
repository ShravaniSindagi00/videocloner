export default function Description({ video, analysis }) {
    const containerStyle = {
        background: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '24px',
    };

    const headerStyle = {
        fontSize: '18px',
        fontWeight: 600,
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: '#111827',
    };

    const summaryStyle = {
        background: '#fcfaff',
        padding: '12px',
        borderRadius: '8px',
        marginBottom: '16px',
        border: '1px solid #f3e8ff',
        color: '#6b21a8',
        fontSize: '14px',
    };

    const contentStyle = {
        color: '#374151',
        fontSize: '14px',
        lineHeight: 1.625,
        whiteSpace: 'pre-wrap',
    };

    return (
        <div id="section-description">
            <div style={containerStyle}>
                <h3 style={headerStyle}>
                    <i className="fa-regular fa-file-lines" style={{ color: '#2563eb' }}></i> Description
                </h3>

                {analysis?.analysis?.summary && (
                    <div style={summaryStyle}>
                        {analysis.analysis.summary}
                    </div>
                )}
                <div style={contentStyle}>
                    {video.description || 'No description available.'}
                </div>
            </div>
        </div>
    );
}