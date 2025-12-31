'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/Layout';
import AIToolbar from '@/components/AIToolbar';
import BestTimesWidget from '@/components/scheduling/BestTimesWidget';
import { getIdeas, updateIdea, deleteIdea, moveIdeaToStatus } from '@/lib/idea-inbox';
import { predictPerformance, getVideoHistory } from '@/lib/prediction-engine';
import { formatNumber } from '@/lib/utils';
import { savePost } from '@/lib/calendar';
import { Scheduling } from '@/lib/scheduling';

export default function DraftsPage() {
    const router = useRouter();
    const [ideas, setIdeas] = useState([]);
    const [draggedItem, setDraggedItem] = useState(null);
    const [filter, setFilter] = useState('all');
    const [editingIdea, setEditingIdea] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [prediction, setPrediction] = useState(null);
    const [predicting, setPredicting] = useState(false);

    const statuses = [
        { id: 'idea', name: 'Ideas', icon: 'fa-lightbulb', color: '#f59e0b' },
        { id: 'draft', name: 'In Progress', icon: 'fa-pen', color: '#3b82f6' },
        { id: 'ready', name: 'Ready', icon: 'fa-check-circle', color: '#10b981' },
        { id: 'scheduled', name: 'Scheduled', icon: 'fa-calendar', color: '#6b7280' }
    ];

    useEffect(() => {
        loadIdeas();
    }, []);

    const loadIdeas = () => {
        const allIdeas = getIdeas();
        setIdeas(allIdeas);
    };

    const handleDragStart = (e, idea) => {
        setDraggedItem(idea);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e, status) => {
        e.preventDefault();
        if (draggedItem) {
            moveIdeaToStatus(draggedItem.id, status);

            // If moved to Scheduled, creating a synced Calendar event
            if (status === 'scheduled') {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                const dateStr = tomorrow.toISOString().split('T')[0];

                // Extract title from content (first line or first 50 chars)
                const title = draggedItem.content.split('\n')[0].substring(0, 50) + (draggedItem.content.length > 50 ? '...' : '');

                savePost({
                    title: title,
                    content: draggedItem.content,
                    platform: draggedItem.platform,
                    scheduledDate: dateStr,
                    scheduledTime: '10:00', // Default morning slot
                    status: 'scheduled',
                    notes: `Imported from Drafts: ${draggedItem.category || 'General'}`
                });

                alert(`✅ Auto-scheduled for tomorrow (${dateStr})!\nCheck the Calendar to adjust time.`);
            }

            setDraggedItem(null);
            loadIdeas();
        }
    };

    const handleDelete = (ideaId) => {
        if (confirm('Delete this idea?')) {
            deleteIdea(ideaId);
            loadIdeas();
        }
    };

    const handleEdit = (idea) => {
        setEditingIdea(idea);
        setEditContent(idea.content);
        setPrediction(null); // Reset prediction when opening new idea
    };

    const handleSaveEdit = () => {
        if (editingIdea) {
            updateIdea(editingIdea.id, { content: editContent });
            setEditingIdea(null);
            setEditContent('');
            loadIdeas();
        }
    };

    const handleCancelEdit = () => {
        setEditingIdea(null);
        setEditContent('');
    };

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
            alert('Failed to generate prediction');
        } finally {
            setPredicting(false);
        }
    };

    const getIdeasByStatus = (status) => {
        let filtered = ideas.filter(i => i.status === status);
        if (filter !== 'all') {
            filtered = filtered.filter(i => i.platform === filter || i.platform === 'all');
        }
        return filtered;
    };

    const platformIcons = {
        all: 'fa-globe',
        youtube: 'fa-youtube',
        instagram: 'fa-instagram',
        tiktok: 'fa-tiktok'
    };

    const platformColors = {
        all: '#6b7280',
        youtube: '#dc2626',
        instagram: '#db2777',
        tiktok: '#000000'
    };

    return (
        <Layout currentView="drafts">
            <div style={{ padding: '40px 32px', height: '100vh', overflow: 'hidden' }}>
                {/* Header */}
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

                {/* Kanban Board */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '20px',
                    height: 'calc(100vh - 180px)',
                    overflow: 'hidden'
                }}>
                    {statuses.map(status => {
                        const statusIdeas = getIdeasByStatus(status.id);

                        return (
                            <div
                                key={status.id}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, status.id)}
                                style={{
                                    background: 'white',
                                    borderRadius: '16px',
                                    border: '1px solid #e5e7eb',
                                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    overflow: 'hidden',
                                    transition: 'box-shadow 0.2s',
                                }}
                                onDragEnter={(e) => {
                                    e.currentTarget.style.boxShadow = '0 0 0 2px #3b82f6, 0 4px 12px rgba(59, 130, 246, 0.15)';
                                }}
                                onDragLeave={(e) => {
                                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.04)';
                                }}
                            >
                                {/* Column Header */}
                                <div style={{
                                    padding: '16px 20px',
                                    borderBottom: '1px solid #e5e7eb',
                                    background: 'white'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                                        <i className={`fa-solid ${status.icon}`} style={{ color: status.color, fontSize: '16px' }}></i>
                                        <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#111827', margin: 0 }}>
                                            {status.name}
                                        </h3>
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                        {statusIdeas.length} item{statusIdeas.length !== 1 ? 's' : ''}
                                    </div>
                                </div>

                                {/* Best Times Widget for Ready column */}
                                {status.id === 'ready' && statusIdeas.length > 0 && (
                                    <div style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb' }}>
                                        <BestTimesWidget
                                            platform="youtube"
                                            compact={true}
                                            onSelectTime={(slot) => {
                                                // Could open a scheduling modal here
                                                alert(`Schedule for ${slot.displayDate || slot.label}`);
                                            }}
                                        />
                                    </div>
                                )}

                                {/* Cards */}
                                <div style={{
                                    flex: 1,
                                    overflowY: 'auto',
                                    padding: '16px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px'
                                }}>
                                    {statusIdeas.length === 0 ? (
                                        <div style={{
                                            textAlign: 'center',
                                            padding: '48px 20px',
                                            color: '#9ca3af',
                                            fontSize: '13px'
                                        }}>
                                            <div style={{
                                                width: '56px',
                                                height: '56px',
                                                background: '#f3f4f6',
                                                borderRadius: '12px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                margin: '0 auto 12px'
                                            }}>
                                                <i className={`fa-solid ${status.icon}`} style={{ fontSize: '24px', color: '#d1d5db' }}></i>
                                            </div>
                                            <div style={{ fontWeight: '500', color: '#6b7280', marginBottom: '4px' }}>No items yet</div>
                                            <div style={{ fontSize: '12px' }}>Drag ideas here to move them</div>
                                        </div>
                                    ) : (
                                        <AnimatePresence>
                                            {statusIdeas.map((idea, index) => (
                                                <motion.div
                                                    key={idea.id}
                                                    layout
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, scale: 0.95 }}
                                                    transition={{ duration: 0.2, delay: index * 0.03 }}
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, idea)}
                                                    onClick={() => handleEdit(idea)}
                                                    style={{
                                                        background: 'white',
                                                        padding: '16px',
                                                        borderRadius: '10px',
                                                        border: '1px solid #e5e7eb',
                                                        borderLeft: `3px solid ${platformColors[idea.platform] || '#6b7280'}`,
                                                        cursor: 'grab',
                                                        boxShadow: draggedItem?.id === idea.id ? '0 8px 20px rgba(0,0,0,0.15)' : '0 1px 2px rgba(0,0,0,0.04)'
                                                    }}
                                                    whileHover={{ y: -2, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                                                    whileTap={{ scale: 0.98 }}
                                                >
                                                    {/* Platform Icon */}
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                                        <i
                                                            className={`fa-brands ${platformIcons[idea.platform]}`}
                                                            style={{ color: platformColors[idea.platform], fontSize: '16px' }}
                                                        ></i>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDelete(idea.id);
                                                            }}
                                                            style={{
                                                                background: 'none',
                                                                border: 'none',
                                                                color: '#9ca3af',
                                                                cursor: 'pointer',
                                                                fontSize: '12px',
                                                                padding: '2px'
                                                            }}
                                                        >
                                                            <i className="fa-solid fa-trash"></i>
                                                        </button>
                                                    </div>

                                                    {/* Content */}
                                                    <div style={{
                                                        fontSize: '14px',
                                                        color: '#374151',
                                                        marginBottom: '10px',
                                                        lineHeight: '1.5',
                                                        maxHeight: '100px',
                                                        overflow: 'hidden'
                                                    }}>
                                                        {idea.content}
                                                    </div>

                                                    {/* Category Tag */}
                                                    {idea.category && (
                                                        <div style={{
                                                            display: 'inline-block',
                                                            padding: '4px 10px',
                                                            background: '#f3f4f6',
                                                            borderRadius: '6px',
                                                            fontSize: '11px',
                                                            color: '#6b7280',
                                                            fontWeight: '500',
                                                            marginBottom: '8px'
                                                        }}>
                                                            {idea.category}
                                                        </div>
                                                    )}

                                                    {/* Actions */}
                                                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                                                        {status.id === 'ready' && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const draftData = {
                                                                        title: idea.content.split('\n')[0].substring(0, 50),
                                                                        content: idea.content,
                                                                        platform: idea.platform,
                                                                        category: idea.category
                                                                    };
                                                                    router.push(`/calendar?draft=${encodeURIComponent(JSON.stringify(draftData))}`);
                                                                }}
                                                                style={{
                                                                    flex: 1,
                                                                    padding: '6px 12px',
                                                                    fontSize: '12px',
                                                                    fontWeight: '600',
                                                                    color: '#2563eb',
                                                                    background: '#eff6ff',
                                                                    border: '1px solid #2563eb',
                                                                    borderRadius: '6px',
                                                                    cursor: 'pointer'
                                                                }}
                                                            >
                                                                <i className="fa-solid fa-calendar-plus" style={{ marginRight: '4px' }}></i>
                                                                Add to Calendar
                                                            </button>
                                                        )}
                                                        {status.id === 'scheduled' && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    router.push('/calendar');
                                                                }}
                                                                style={{
                                                                    flex: 1,
                                                                    padding: '6px 12px',
                                                                    fontSize: '12px',
                                                                    fontWeight: '600',
                                                                    color: '#6b7280',
                                                                    background: 'white',
                                                                    border: '1px solid #d1d5db',
                                                                    borderRadius: '6px',
                                                                    cursor: 'pointer'
                                                                }}
                                                            >
                                                                <i className="fa-solid fa-eye" style={{ marginRight: '4px' }}></i>
                                                                View in Calendar
                                                            </button>
                                                        )}
                                                    </div>

                                                    {/* Timestamp */}
                                                    <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '8px' }}>
                                                        {new Date(idea.createdAt).toLocaleDateString()}
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Edit Modal */}
                {
                    editingIdea && (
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
                    )
                }
            </div>
        </Layout>
    );
}
