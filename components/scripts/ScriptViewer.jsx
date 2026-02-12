'use client';

import { useState } from 'react';
import KeywordPanel from './KeywordPanel';

export default function ScriptViewer({ content, metadata, onReset, onSave }) {
    const [editableContent, setEditableContent] = useState(content);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedKeywords, setSelectedKeywords] = useState([]);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState('idle'); // 'idle', 'saving', 'saved', 'error'
    const [errorMessage, setErrorMessage] = useState('');
    const handleKeywordsSelected = (keywords) => {
        setSelectedKeywords(keywords);
        // Could also store in context/global state for use in Optimize flow
        console.log('Keywords selected for SEO:', keywords);
    };

    // Split content by ### sections for a "Structured" view
    const sections = editableContent.split('###').filter(s => s.trim()).map(s => {
        const lines = s.trim().split('\n');
        const title = lines[0].trim();
        const body = lines.slice(1).join('\n').trim();
        return { title, body };
    });

    const handleSaveToDrafts = async () => {
        setSaveStatus('saving');
        setErrorMessage('');
        
        try {
            // Get user_id from auth API
            const authResponse = await fetch('/api/auth/me');
            if (!authResponse.ok) {
                throw new Error('Please sign in to save scripts');
            }
            const authData = await authResponse.json();
            const user_id = authData.user.id; // Use numeric id from users table
            
            // Parse script into sections
            const sections = editableContent.split('###').filter(s => s.trim()).map(s => {
                const lines = s.trim().split('\n');
                const title = lines[0].trim();
                const body = lines.slice(1).join('\n').trim();
                return { title, body };
            });

            // Prepare data for API
            const scriptData = {
                user_id,
                topic: metadata?.topic || 'Untitled Script',
                script_text: editableContent,
                script_json: { sections },
                metadata: metadata ? {
                    type: metadata.type,
                    length: metadata.length,
                    tone: metadata.tone,
                    userStyle: metadata.userStyle,
                    context: metadata.context
                } : null
            };

            // Save to database via API
            const response = await fetch('/api/scripts/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(scriptData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Failed to save script');
            }

            // Show success state
            setSaveStatus('saved');
            
            // Revert to idle after 2 seconds
            setTimeout(() => {
                setSaveStatus('idle');
            }, 2000);
            
            if (onSave) onSave();
        } catch (error) {
            console.error('Save error:', error);
            setSaveStatus('error');
            setErrorMessage(error.message);
            
            // Revert to idle after 3 seconds
            setTimeout(() => {
                setSaveStatus('idle');
                setErrorMessage('');
            }, 3000);
        }
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '60px auto', padding: '0 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
                <button
                    onClick={onReset}
                    style={{ background: 'none', border: 'none', color: '#6b7280', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <i className="fa-solid fa-arrow-left"></i> Start New Script
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {errorMessage && (
                        <span style={{ color: '#ef4444', fontSize: '13px', fontWeight: '500' }}>
                            {errorMessage}
                        </span>
                    )}
                    <button
                        onClick={handleSaveToDrafts}
                        disabled={saveStatus === 'saving' || saveStatus === 'saved'}
                        style={{ 
                            padding: '10px 24px', 
                            borderRadius: '12px', 
                            background: saveStatus === 'saved' ? '#10b981' : saveStatus === 'error' ? '#ef4444' : saveStatus === 'saving' ? '#6b7280' : '#111827', 
                            color: 'white', 
                            border: 'none', 
                            fontWeight: '600', 
                            cursor: saveStatus === 'saving' || saveStatus === 'saved' ? 'wait' : 'pointer',
                            transition: 'all 0.3s ease'
                        }}
                    >
                        {saveStatus === 'saving' && '⏳ Saving...'}
                        {saveStatus === 'saved' && '✓ Saved'}
                        {saveStatus === 'error' && '✗ Failed'}
                        {saveStatus === 'idle' && 'Save'}
                    </button>
                </div>
            </div>

            {isEditing ? (
                <textarea
                    value={editableContent}
                    onChange={(e) => setEditableContent(e.target.value)}
                    style={{ width: '100%', minHeight: '600px', padding: '40px', borderRadius: '24px', border: '1px solid #e5e7eb', boxShadow: 'var(--shadow-lg)', fontSize: '16px', lineHeight: '1.8', outline: 'none', fontFamily: 'inherit' }}
                />
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {sections.map((section, idx) => (
                        <div key={idx} style={{ background: 'white', borderRadius: '20px', padding: '32px', border: '1px solid #f1f5f9', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                            <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
                                {section.title}
                            </h3>
                            <div style={{ fontSize: '18px', lineHeight: '1.8', color: '#374151', whiteSpace: 'pre-wrap' }}>
                                {section.body}
                            </div>
                        </div>
                    ))}

                    {sections.length === 0 && (
                        <div style={{ background: 'white', borderRadius: '24px', padding: '40px', border: '1px solid #e5e7eb', fontSize: '18px', lineHeight: '1.8', color: '#374151', whiteSpace: 'pre-wrap' }}>
                            {editableContent}
                        </div>
                    )}
                </div>
            )}

            {/* Keyword Suggestions Panel */}
            <KeywordPanel
                scriptText={editableContent}
                title=""
                onKeywordsSelected={handleKeywordsSelected}
            />

            {/* Show selected keywords if any */}
            {selectedKeywords.length > 0 && (
                <div style={{
                    marginTop: '24px',
                    padding: '16px 20px',
                    backgroundColor: '#ecfdf5',
                    borderRadius: '12px',
                    border: '1px solid #a7f3d0'
                }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#047857', marginBottom: '8px' }}>
                        <i className="fa-solid fa-check-circle" style={{ marginRight: '6px' }}></i>
                        Keywords Added to SEO
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {selectedKeywords.map((kw, i) => (
                            <span key={i} style={{
                                padding: '4px 10px',
                                backgroundColor: 'white',
                                borderRadius: '6px',
                                fontSize: '12px',
                                color: '#065f46',
                                fontWeight: '500'
                            }}>
                                {kw}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
