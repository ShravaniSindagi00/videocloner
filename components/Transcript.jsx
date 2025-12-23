export default function Transcript({ analysis, analysisLoading }) {
    const containerStyle = {
        backgroundColor: 'white',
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

    const boxStyle = {
        backgroundColor: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '16px',
        fontSize: '14px',
        lineHeight: 1.6,
        color: '#374151',
        maxHeight: '384px',
        overflowY: 'auto',
    };

    const loadingStyle = {
        fontStyle: 'italic',
        color: '#6b7280',
    };

    const errorStyle = {
        fontStyle: 'italic',
        color: '#ef4444',
    };

    return (
        <div id="section-transcript">
            <div style={containerStyle}>
                <h3 style={headerStyle}>
                    <i className="fa-solid fa-microphone" style={{ color: '#2563eb' }}></i> Transcript
                </h3>
                <div style={boxStyle}>
                    {analysisLoading ? (
                        <p style={loadingStyle}>Loading transcript...</p>
                    ) : analysis?.fullText ? (
                        <p>{analysis.fullText}</p>
                    ) : (
                        <p style={errorStyle}>Transcript not available or analysis pending.</p>
                    )}
                </div>
            </div>
        </div>
    );
}