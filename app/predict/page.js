'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { predictPerformance, getVideoHistory } from '@/lib/prediction-engine';
import { formatNumber } from '@/lib/utils';
import { saveIdea } from '@/lib/idea-inbox';

export default function PredictPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        title: '',
        category: 'tech',
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledTime: '18:00',
        thumbnail: '',
        script: ''
    });
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);

    const handlePredict = async () => {
        if (!formData.title) {
            alert('Please enter a title');
            return;
        }

        setLoading(true);
        try {
            const history = getVideoHistory();
            const result = await predictPerformance(formData, history);
            setPrediction(result);
        } catch (error) {
            console.error('Prediction error:', error);
            alert('Error generating prediction');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToCalendar = () => {
        // Save to calendar as draft
        router.push(`/calendar?draft=${encodeURIComponent(JSON.stringify(formData))}`);
    };

    const handleSaveToKanban = () => {
        saveIdea({
            content: `${formData.title}\n\nCategory: ${formData.category}\n\nScript/Notes:\n${formData.script || 'No script provided.'}\n\nPrediction: ${prediction.predicted} views`,
            platform: 'all',
            category: formData.category,
            status: 'idea',
            tags: ['prediction', formData.category]
        });
        router.push('/drafts');
    };

    return (
        <Layout currentView="predict">
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{ marginBottom: '32px' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                        Performance Prediction
                    </h1>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        Predict how your content will perform using AI-powered analysis and historical patterns.
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: prediction ? '1fr 1fr' : '1fr', gap: '24px' }}>
                    {/* Input Form */}
                    <div style={{
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '24px'
                    }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                            Video Details
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {/* Title */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Title *
                                </label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                    placeholder="Enter your video title..."
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none'
                                    }}
                                />
                                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                                    {formData.title.length} characters
                                </div>
                            </div>

                            {/* Category */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Category
                                </label>
                                <select
                                    value={formData.category}
                                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        background: 'white'
                                    }}
                                >
                                    <option value="tech">Technology</option>
                                    <option value="education">Education</option>
                                    <option value="entertainment">Entertainment</option>
                                    <option value="lifestyle">Lifestyle</option>
                                    <option value="gaming">Gaming</option>
                                    <option value="business">Business</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            {/* Date & Time */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                        Scheduled Date
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.scheduledDate}
                                        onChange={(e) => setFormData(prev => ({ ...prev, scheduledDate: e.target.value }))}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            fontSize: '14px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            outline: 'none'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                        Time
                                    </label>
                                    <input
                                        type="time"
                                        value={formData.scheduledTime}
                                        onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            fontSize: '14px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '8px',
                                            outline: 'none'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Script / Outline */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Video Script / Outline (Optional)
                                </label>
                                <textarea
                                    value={formData.script}
                                    onChange={(e) => setFormData(prev => ({ ...prev, script: e.target.value }))}
                                    placeholder="Paste your script, notes, or rough outline here for deeper AI analysis..."
                                    rows={6}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        fontFamily: 'inherit',
                                        resize: 'vertical'
                                    }}
                                />
                                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                                    Helps AI analyze pacing, hooks, and value proposition.
                                </div>
                            </div>

                            {/* Thumbnail URL (optional) */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Thumbnail URL (optional)
                                </label>
                                <input
                                    type="url"
                                    value={formData.thumbnail}
                                    onChange={(e) => setFormData(prev => ({ ...prev, thumbnail: e.target.value }))}
                                    placeholder="https://..."
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            {/* Predict Button */}
                            <button
                                onClick={handlePredict}
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    fontSize: '15px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: loading ? '#9ca3af' : '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    marginTop: '8px'
                                }}
                            >
                                {loading ? (
                                    <>
                                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                                        Predict Performance
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Prediction Results */}
                    {prediction && (
                        <div style={{
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '24px'
                        }}>
                            {prediction.predicted === null ? (
                                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                                    <div style={{
                                        width: '64px',
                                        height: '64px',
                                        background: '#fef3c7',
                                        borderRadius: '50%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto 16px'
                                    }}>
                                        <i className="fa-solid fa-database" style={{ fontSize: '28px', color: '#f59e0b' }}></i>
                                    </div>
                                    <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                                        {prediction.confidence}
                                    </h4>
                                    <p style={{ fontSize: '14px', color: '#6b7280' }}>
                                        {prediction.message}
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '20px' }}>
                                        Prediction Results
                                    </h3>

                                    {/* Main Prediction */}
                                    <div style={{
                                        background: '#eff6ff',
                                        border: '1px solid #dbeafe',
                                        borderRadius: '12px',
                                        padding: '20px',
                                        marginBottom: '20px'
                                    }}>
                                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#1e40af', marginBottom: '8px' }}>
                                            PREDICTED VIEWS
                                        </div>
                                        <div style={{ fontSize: '36px', fontWeight: '700', color: '#1e3a8a', marginBottom: '8px' }}>
                                            {formatNumber(prediction.predicted)}
                                        </div>
                                        <div style={{ fontSize: '14px', color: '#3b82f6' }}>
                                            Range: {formatNumber(prediction.range.min)} - {formatNumber(prediction.range.max)}
                                        </div>
                                        <div style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            marginTop: '12px',
                                            padding: '6px 12px',
                                            background: 'white',
                                            borderRadius: '6px',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: prediction.confidence === 'HIGH' ? '#059669' : prediction.confidence === 'MEDIUM' ? '#f59e0b' : '#dc2626'
                                        }}>
                                            <i className="fa-solid fa-chart-line"></i>
                                            Confidence: {prediction.confidence}
                                        </div>
                                    </div>

                                    {/* AI Analysis */}
                                    {prediction.llmInsights && (
                                        <div style={{
                                            background: '#fef3c7',
                                            border: '1px solid #fde68a',
                                            borderRadius: '12px',
                                            padding: '16px',
                                            marginBottom: '20px'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                                <i className="fa-solid fa-robot" style={{ fontSize: '18px', color: '#f59e0b' }}></i>
                                                <span style={{ fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
                                                    AI Title Analysis
                                                </span>
                                            </div>
                                            <div style={{ fontSize: '24px', fontWeight: '700', color: '#78350f', marginBottom: '8px' }}>
                                                {prediction.llmInsights.titleQuality}/10
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#92400e', marginBottom: '12px' }}>
                                                {prediction.llmInsights.improvements[0]}
                                            </div>
                                            {prediction.llmInsights.improvements.length > 1 && (
                                                <div style={{ fontSize: '12px', color: '#a16207' }}>
                                                    💡 {prediction.llmInsights.improvements[1]}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Similar Videos */}
                                    {prediction.similarVideos && prediction.similarVideos.length > 0 && (
                                        <div style={{ marginBottom: '20px' }}>
                                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                                📊 Based on {prediction.similarVideos.length} similar videos:
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {prediction.similarVideos.slice(0, 3).map((similar, i) => (
                                                    <div
                                                        key={i}
                                                        style={{
                                                            padding: '10px 12px',
                                                            background: '#f9fafb',
                                                            borderRadius: '8px',
                                                            fontSize: '13px',
                                                            color: '#374151'
                                                        }}
                                                    >
                                                        <div style={{ fontWeight: '500', marginBottom: '4px' }}>
                                                            {similar.video.title}
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                                            {formatNumber(similar.video.views || 0)} views • {(similar.similarity * 100).toFixed(0)}% match
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* AI Recommendations */}
                                    {prediction.llmInsights && (
                                        <div>
                                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                                                💡 AI Recommendations:
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {prediction.llmInsights.recommendations.map((rec, i) => (
                                                    <div
                                                        key={i}
                                                        style={{
                                                            padding: '12px',
                                                            background: '#f0fdf4',
                                                            border: '1px solid #bbf7d0',
                                                            borderRadius: '8px',
                                                            fontSize: '13px',
                                                            color: '#166534'
                                                        }}
                                                    >
                                                        • {rec}
                                                    </div>
                                                ))}
                                            </div>
                                            <div style={{
                                                marginTop: '12px',
                                                padding: '10px 12px',
                                                background: '#eff6ff',
                                                borderRadius: '8px',
                                                fontSize: '13px',
                                                color: '#1e40af'
                                            }}>
                                                <strong>Predicted Engagement:</strong> {prediction.llmInsights.engagement}
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                                        <button
                                            onClick={handleSaveToKanban}
                                            style={{
                                                flex: 1,
                                                padding: '12px',
                                                fontSize: '14px',
                                                fontWeight: '600',
                                                color: 'white',
                                                background: '#2563eb',
                                                border: 'none',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <i className="fa-solid fa-layer-group"></i>
                                            Save to Drafts
                                        </button>
                                        <button
                                            onClick={handleSaveToCalendar}
                                            style={{
                                                flex: 1,
                                                padding: '12px',
                                                fontSize: '14px',
                                                fontWeight: '600',
                                                color: '#2563eb',
                                                background: 'white',
                                                border: '1px solid #2563eb',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <i className="fa-regular fa-calendar-plus"></i>
                                            Add to Calendar
                                        </button>
                                    </div>
                                    {/* Smart Actions & Harmonization */}
                                    <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
                                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                            Next Steps
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                            <button
                                                style={{
                                                    padding: '10px',
                                                    background: '#f9fafb',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '8px',
                                                    cursor: 'pointer',
                                                    textAlign: 'left'
                                                }}
                                                onClick={() => alert('Generating full creative brief... (Feature coming next)')}
                                            >
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
                                                    <i className="fa-solid fa-file-pen" style={{ color: '#7c3aed', marginRight: '6px' }}></i>
                                                    Generate Brief
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#6b7280' }}>
                                                    Create production guide
                                                </div>
                                            </button>
                                            <button
                                                style={{
                                                    padding: '10px',
                                                    background: '#f9fafb',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '8px',
                                                    cursor: 'pointer',
                                                    textAlign: 'left'
                                                }}
                                                onClick={() => alert('Opening Remix Engine... (Feature coming next)')}
                                            >
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
                                                    <i className="fa-solid fa-rotate" style={{ color: '#0ea5e9', marginRight: '6px' }}></i>
                                                    Remix / Repurpose
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#6b7280' }}>
                                                    Adapt for Shorts/TikTok
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}
