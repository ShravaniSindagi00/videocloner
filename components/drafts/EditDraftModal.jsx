
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/Layout';
import AIToolbar from '@/components/AIToolbar';
import BestTimesWidget from '@/components/scheduling/BestTimesWidget';
import { getIdeas, updateIdea, deleteIdea, moveIdeaToStatus } from '@/lib/idea-inbox';
import { predictPerformance, getVideoHistory } from '@/lib/prediction-engine';
import { formatNumber } from '@/lib/utils';
import { savePost } from '@/lib/calendar';
import { Scheduling } from '@/lib/scheduling';
export default function EditDraftModal({ editingIdea, editContent, setEditContent, handleSaveEdit, handleCancelEdit, prediction, predicting, setPrediction, setPredicting }) {


    const handlePredict = async () => {
        if (!editingIdea) return;
        setPredicting(true);
        try {
            // Extract title from content (first line)
            const title = editContent.split('\n')[0].substring(0, 100);

            // Prepare mock video object for prediction
            const videoData = {
                title: title,
                category: editingIdea.category || 'general',
                scheduledDate: new Date(),
                scheduledTime: '12:00',
                thumbnail: '',
                script: editContent
            };

            const history = await getVideoHistory();
            const result = await predictPerformance(videoData, history);
            setPrediction(result);
        } catch (error) {
            console.error(error);
            toast.error('Failed to generate prediction');
        } finally {
            setPredicting(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '12px',
                maxWidth: '700px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'auto'
            }}>
                {/* Header */}
                <div style={{
                    padding: '24px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                            Edit Draft
                        </h3>
                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                            Use AI tools below to improve your content
                        </div>
                    </div>
                    <button
                        onClick={handleCancelEdit}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'transparent',
                            color: '#9ca3af',
                            cursor: 'pointer',
                            fontSize: '18px'
                        }}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                {/* Content Editor */}
                <div style={{ padding: '24px' }}>
                    <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={10}
                        style={{
                            width: '100%',
                            padding: '16px',
                            fontSize: '14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '8px',
                            outline: 'none',
                            resize: 'vertical',
                            fontFamily: 'inherit',
                            lineHeight: '1.6'
                        }}
                        placeholder="Write your content here..."
                    />

                    {/* AI Toolbar */}
                    <AIToolbar
                        content={editContent}
                        onContentChange={setEditContent}
                        platform={editingIdea.platform}
                    />

                    {/* Prediction Section */}
                    <div style={{ marginTop: '20px', padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: prediction ? '16px' : '0' }}>
                            <div>
                                <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>
                                    <i className="fa-solid fa-crystal-ball" style={{ color: '#8b5cf6', marginRight: '8px' }}></i>
                                    AI Performance Prediction
                                </h4>
                                {!prediction && <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>Analyze script & title potential</p>}
                            </div>
                            <button
                                onClick={handlePredict}
                                disabled={predicting}
                                style={{
                                    padding: '8px 16px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: prediction ? '#64748b' : '#8b5cf6',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: predicting ? 'wait' : 'pointer',
                                    opacity: predicting ? 0.7 : 1
                                }}
                            >
                                {predicting ? 'Analyzing...' : (prediction ? 'Refresh Prediction' : 'Predict Success')}
                            </button>
                        </div>

                        {prediction && (
                            <div style={{ animation: 'fadeIn 0.3s ease-in-out' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                                    <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                                        <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>Predicted Views</div>
                                        <div style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginTop: '4px' }}>
                                            {formatNumber(prediction.predicted)}
                                        </div>
                                    </div>
                                    <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                                        <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>Confidence</div>
                                        <div style={{ fontSize: '14px', fontWeight: '600', color: prediction.confidence === 'HIGH' ? '#10b981' : '#f59e0b', marginTop: '8px' }}>
                                            {prediction.confidence}
                                        </div>
                                    </div>
                                </div>

                                {prediction.llmInsights && (
                                    <div style={{ background: 'white', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '8px' }}>🚀 AI Improvements:</div>
                                        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#475569' }}>
                                            {prediction.llmInsights.improvements?.slice(0, 2).map((imp, i) => (
                                                <li key={i} style={{ marginBottom: '4px' }}>{imp}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    {/* Save/Cancel Buttons */}
                    <div style={{
                        display: 'flex',
                        gap: '12px',
                        marginTop: '24px',
                        paddingTop: '20px',
                        borderTop: '1px solid #e5e7eb'
                    }}>
                        <button
                            onClick={handleCancelEdit}
                            style={{
                                flex: 1,
                                padding: '12px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#6b7280',
                                background: 'white',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSaveEdit}
                            style={{
                                flex: 1,
                                padding: '12px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            <i className="fa-solid fa-check" style={{ marginRight: '8px' }}></i>
                            Save Changes
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}