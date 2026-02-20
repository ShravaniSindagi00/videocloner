'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * ScriptRefinement
 * A clean, integrated UI for refining scripts using AI prompts.
 */
export default function ScriptRefinement({ 
    scriptId, 
    initialContent, 
    topic,
    language = 'English',
    onUpdate,
    viewMode: externalViewMode,
    onViewModeChange
}) {
    const [instruction, setInstruction] = useState('');
    const [content, setContent] = useState(initialContent);
    const [loading, setLoading] = useState(false);
    
    // Support both internal and external viewMode
    const [internalViewMode, setInternalViewMode] = useState('editor');
    const viewMode = externalViewMode || internalViewMode;
    const setViewMode = onViewModeChange || setInternalViewMode;
    
    // Restore history for Undo
    const [history, setHistory] = useState([initialContent]);
    const [historyIndex, setHistoryIndex] = useState(0);

    // Sync content if initialContent changes (e.g. from parent)
    useEffect(() => {
        if (initialContent !== content && historyIndex === 0) {
            setContent(initialContent);
            setHistory([initialContent]);
        }
    }, [initialContent]);

    const handleApplyEdits = async (customInstruction) => {
        const activeInstruction = customInstruction || instruction;
        if (!activeInstruction.trim()) return;

        setLoading(true);
        try {
            const response = await fetch(`/api/scripts/${scriptId}/refine`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ instruction: activeInstruction })
            });

            const data = await response.json();
            if (data.success) {
                const newContent = data.script.script_content;
                setContent(newContent);
                setInstruction('');
                
                // Update history
                const newHistory = [...history.slice(0, historyIndex + 1), newContent];
                setHistory(newHistory);
                setHistoryIndex(newHistory.length - 1);
                
                if (onUpdate) onUpdate(newContent);
            } else {
                toast.error(data.error || 'Failed to refine script');
            }
        } catch (error) {
            console.error('Refinement error:', error);
            toast.error('Something went wrong during refinement.');
        } finally {
            setLoading(false);
        }
    };

    const handleUndo = () => {
        if (historyIndex > 0) {
            const prevIndex = historyIndex - 1;
            setHistoryIndex(prevIndex);
            setContent(history[prevIndex]);
            if (onUpdate) onUpdate(history[prevIndex]);
        }
    };

    const quickActions = [
        { label: 'Facts', icon: '📖', prompt: 'Add more interesting facts from the research data.' },
        { label: 'Hooks', icon: '🔑', prompt: 'Make the hook punchier and more curiosity-driven.' },
    ];

    return (
        <div style={{
            background: 'transparent',
            color: '#111827',
            overflow: 'hidden',
            marginTop: '0px'
        }}>
            {/* Header / Toolbar - Only show if NO externalViewMode */}
            {!externalViewMode && (
                <div style={{
                    padding: '0 0 16px 0',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    {/* Undo Button */}
                    <button 
                        style={{
                            ...iconButtonStyle, 
                            opacity: historyIndex > 0 ? 1 : 0.3,
                            cursor: historyIndex > 0 ? 'pointer' : 'default',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '13px',
                            fontWeight: '500'
                        }} 
                        onClick={handleUndo}
                        disabled={historyIndex === 0}
                        title="Get back to previous version"
                    >
                        <span>↩️</span>
                        <span>Undo</span>
                    </button>

                    {/* View Toggles */}
                    <div style={{ 
                        background: '#f3f4f6', 
                        borderRadius: '8px', 
                        padding: '4px', 
                        display: 'flex', 
                        gap: '2px' 
                    }}>
                        <button 
                            onClick={() => setViewMode('editor')}
                            style={viewMode === 'editor' ? activeTabStyle : inactiveTabStyle}
                        >
                            Editor
                        </button>
                        <button 
                            onClick={() => setViewMode('preview')}
                            style={viewMode === 'preview' ? activeTabStyle : inactiveTabStyle}
                        >
                            Preview
                        </button>
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div style={{ 
                minHeight: '400px', 
                position: 'relative',
                background: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
            }}>
                <AnimatePresence mode="wait">
                    {viewMode === 'editor' ? (
                        <motion.div
                            key="editor"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ height: '100%' }}
                        >
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                style={{
                                    width: '100%',
                                    minHeight: '400px',
                                    background: 'transparent',
                                    border: 'none',
                                    padding: '24px',
                                    color: '#374151',
                                    fontSize: '14px',
                                    lineHeight: '1.6',
                                    outline: 'none',
                                    resize: 'vertical',
                                    fontFamily: 'inherit',
                                    direction: language === 'Arabic' ? 'rtl' : 'ltr'
                                }}
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="preview"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ 
                                padding: '32px', 
                                maxHeight: '600px', 
                                overflowY: 'auto',
                                direction: language === 'Arabic' ? 'rtl' : 'ltr'
                            }}
                            className="refinement-preview"
                        >
                            <style jsx global>{`
                                .refinement-preview h1 { font-size: 1.8em; margin-bottom: 0.5em; color: #111827; }
                                .refinement-preview h2 { font-size: 1.4em; margin-top: 1em; color: #1f2937; }
                                .refinement-preview h3 { font-size: 1.25em; margin-bottom: 0.5em; color: #374151; }
                                .refinement-preview p { margin-bottom: 1em; color: #4b5563; line-height: 1.6; }
                                .refinement-preview strong { color: #111827; }
                                .refinement-preview hr { border-color: #e5e7eb; margin: 1.5em 0; }
                                .refinement-preview code { background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #d946ef; }
                                
                                /* Highlight Boxes */
                                .refinement-preview blockquote {
                                    background: #f8fafc;
                                    border-left: 4px solid #3b82f6;
                                    padding: 16px 20px;
                                    margin: 24px 0;
                                    border-radius: 0 8px 8px 0;
                                    color: #1e293b;
                                    font-style: normal;
                                }
                                .refinement-preview blockquote strong {
                                    color: #2563eb;
                                    font-size: 0.85rem;
                                    text-transform: uppercase;
                                    letter-spacing: 0.05em;
                                    display: block;
                                    margin-bottom: 4px;
                                }
                            `}</style>
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {content || '*No content to preview*'}
                            </ReactMarkdown>
                        </motion.div>
                    )}
                </AnimatePresence>
                
                {loading && (
                    <div style={{
                        position: 'absolute',
                        top: 0, left: 0, right: 0, bottom: 0,
                        background: 'rgba(255,255,255,0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 20,
                        borderRadius: '12px'
                    }}>
                        <div style={{ textAlign: 'center' }}>
                            <div className="animate-spin" style={{ fontSize: '30px', marginBottom: '10px' }}>✨</div>
                            <div style={{ fontSize: '14px', color: '#2563eb', fontWeight: '500' }}>AI is applying your changes...</div>
                        </div>
                    </div>
                )}
            </div>

            {/* Prompt Area */}
            <div style={{
                padding: '24px 0',
                background: 'transparent'
            }}>
                <div style={{ position: 'relative', marginBottom: '16px' }}>
                    <textarea
                        value={instruction}
                        onChange={(e) => setInstruction(e.target.value)}
                        placeholder="What changes would you like to make?"
                        style={{
                            width: '100%',
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '16px',
                            paddingRight: '120px',
                            color: '#111827',
                            fontSize: '14px',
                            outline: 'none',
                            minHeight: '80px',
                            resize: 'none',
                            transition: 'border-color 0.2s',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                        onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                    />
                    <button
                        onClick={() => handleApplyEdits()}
                        disabled={loading || !instruction.trim()}
                        style={{
                            position: 'absolute',
                            right: '12px',
                            bottom: '12px',
                            padding: '8px 16px',
                            background: loading || !instruction.trim() ? '#e5e7eb' : '#2563eb',
                            color: loading || !instruction.trim() ? '#9ca3af' : '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: loading || !instruction.trim() ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        {loading ? 'Refining...' : 'Apply edits'}
                    </button>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {quickActions.map((action) => (
                        <button
                            key={action.label}
                            onClick={() => handleApplyEdits(action.prompt)}
                            disabled={loading}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '20px',
                                color: '#6b7280',
                                fontSize: '12px',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#f3f4f6';
                                e.currentTarget.style.color = '#111827';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'white';
                                e.currentTarget.style.color = '#6b7280';
                            }}
                        >
                            <span>{action.icon}</span>
                            <span>{action.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

const iconButtonStyle = {
    background: 'transparent',
    border: 'none',
    color: '#6b7280',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '6px',
    transition: 'all 0.2s'
};

const activeTabStyle = {
    padding: '4px 12px',
    background: '#fff',
    color: '#111827',
    border: 'none',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer'
};

const inactiveTabStyle = {
    padding: '4px 12px',
    background: 'transparent',
    color: '#6b7280',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '500',
    cursor: 'pointer'
};
