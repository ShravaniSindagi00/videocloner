import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getIdeas, updateIdea, deleteIdea, moveIdeaToStatus } from '@/lib/idea-inbox';
import BestTimesWidget from '@/components/scheduling/BestTimesWidget';
import { savePost } from '@/lib/calendar';
export default function Board({ filter, statuses, platformIcons, platformColors, setEditingIdea, setEditContent, setPrediction }) {
    const router = useRouter();
    const [draggedItem, setDraggedItem] = useState(null);
    const [ideas, setIdeas] = useState([]);
    const loadIdeas = async () => {
        const allIdeas = await getIdeas();
        setIdeas(allIdeas);
    };
    useEffect(() => {
        loadIdeas();
    }, []);
    const handleDragStart = (e, idea) => {
        setDraggedItem(idea);
        e.dataTransfer.effectAllowed = 'move';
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
    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };
    const getIdeasByStatus = (status) => {
        let filtered = ideas.filter(i => i.status === status);
        if (filter !== 'all') {
            filtered = filtered.filter(i => i.platform === filter || i.platform === 'all');
        }
        return filtered;
    };
    return (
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
                                                {idea.createdAt}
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
    )
}