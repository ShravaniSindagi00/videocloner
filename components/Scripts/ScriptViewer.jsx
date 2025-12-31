'use client';

import { useState } from 'react';
import { saveIdea } from '@/lib/idea-inbox';
import KeywordPanel from '@/components/scripts/KeywordPanel';

export default function ScriptViewer({ content, onReset, onSave }) {
    const [editableContent, setEditableContent] = useState(content);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedKeywords, setSelectedKeywords] = useState([]);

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

    const handleSaveToDrafts = () => {
        saveIdea({
            content: editableContent,
            platform: 'youtube',
            category: 'AI Script'
        });
        alert('✅ Script saved to your Draft Board!');
        if (onSave) onSave();
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '60px auto', padding: '0 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <button
                    onClick={onReset}
                    style={{ background: 'none', border: 'none', color: '#6b7280', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <i className="fa-solid fa-arrow-left"></i> Start New Script
                </button>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        onClick={() => setIsEditing(!isEditing)}
                        style={{ padding: '10px 20px', borderRadius: '12px', background: isEditing ? '#2563eb' : 'white', color: isEditing ? 'white' : '#111827', border: '1px solid #e5e7eb', fontWeight: '600', cursor: 'pointer' }}
                    >
                        <i className={`fa-solid ${isEditing ? 'fa-eye' : 'fa-pen'}`} style={{ marginRight: '8px' }}></i>
                        {isEditing ? 'View Structured' : 'Edit Full Script'}
                    </button>
                    <button
                        onClick={handleSaveToDrafts}
                        style={{ padding: '10px 24px', borderRadius: '12px', background: '#111827', color: 'white', border: 'none', fontWeight: '600', cursor: 'pointer' }}
                    >
                        Save to Drafts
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
