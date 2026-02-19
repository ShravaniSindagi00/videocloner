'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { getAllTemplatesWithCustom, getCategories, searchTemplates, getTemplateById } from '@/lib/template-library';
import { saveIdea } from '@/lib/idea-inbox';

export default function TemplateLibraryModal({ isOpen, onClose }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedTemplate, setSelectedTemplate] = useState(null);

    const categories = [
        { id: 'all', label: 'All Templates', count: getAllTemplatesWithCustom().length },
        ...getCategories()
    ];

    const templates = searchQuery
        ? searchTemplates(searchQuery)
        : selectedCategory === 'all'
            ? getAllTemplatesWithCustom()
            : getAllTemplatesWithCustom().filter(t => t.category === selectedCategory);

    const handleUseTemplate = (template) => {
        saveIdea({
            content: template.template,
            platform: 'all',
            category: 'template',
            tags: [template.category, 'template']
        });

        toast.success(`"${template.title}" saved to Idea Inbox!`, {
            description: "Go to Drafts to customize it."
        });
    };

    const handleCopyTemplate = (template) => {
        navigator.clipboard.writeText(template.template);
        toast.success('Template copied to clipboard!');
    };

    if (!isOpen) return null;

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
                maxWidth: '1200px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Header */}
                <div style={{
                    padding: '24px',
                    borderBottom: '1px solid #e5e7eb',
                    background: '#f9fafb'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                            <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                                📚 Template Library
                            </h3>
                            <div style={{ fontSize: '14px', color: '#6b7280' }}>
                                {templates.length} professional templates to kickstart your content
                            </div>
                        </div>
                        <button
                            onClick={onClose}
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

                    {/* Search */}
                    <div style={{ position: 'relative' }}>
                        <i className="fa-solid fa-search" style={{
                            position: 'absolute',
                            left: '14px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#9ca3af',
                            fontSize: '14px'
                        }}></i>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search templates..."
                            style={{
                                width: '100%',
                                padding: '10px 14px 10px 40px',
                                fontSize: '14px',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                outline: 'none'
                            }}
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                    {/* Sidebar */}
                    <div style={{
                        width: '240px',
                        borderRight: '1px solid #e5e7eb',
                        padding: '20px',
                        overflowY: 'auto',
                        background: '#fafafa'
                    }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
                            Categories
                        </div>
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => {
                                    setSelectedCategory(cat.id);
                                    setSearchQuery('');
                                }}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    marginBottom: '4px',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    color: selectedCategory === cat.id ? '#2563eb' : '#374151',
                                    background: selectedCategory === cat.id ? '#eff6ff' : 'transparent',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}
                            >
                                <span>{cat.label}</span>
                                <span style={{ fontSize: '12px', color: selectedCategory === cat.id ? '#2563eb' : '#9ca3af' }}>
                                    {cat.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    {/* Templates Grid */}
                    <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
                        {templates.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
                                <i className="fa-regular fa-file-lines" style={{ fontSize: '48px', marginBottom: '12px', display: 'block', opacity: 0.3 }}></i>
                                <div style={{ fontSize: '16px', fontWeight: '500', marginBottom: '6px' }}>
                                    No templates found
                                </div>
                                <div style={{ fontSize: '14px' }}>
                                    Try a different search or category
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                                {templates.map(template => (
                                    <div
                                        key={template.id}
                                        style={{
                                            padding: '18px',
                                            background: template.isCustom ? '#fef3c7' : '#f9fafb',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '12px',
                                            transition: 'all 0.15s',
                                            cursor: 'pointer'
                                        }}
                                        onClick={() => setSelectedTemplate(template)}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.boxShadow = 'none';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                                            <div style={{ fontSize: '32px' }}>{template.emoji}</div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                                                    {template.title}
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
                                                    {template.description}
                                                </div>
                                                <div style={{
                                                    display: 'inline-block',
                                                    padding: '3px 8px',
                                                    background: template.isCustom ? '#fbbf24' : '#e0e7ff',
                                                    color: template.isCustom ? '#78350f' : '#3730a3',
                                                    borderRadius: '4px',
                                                    fontSize: '11px',
                                                    fontWeight: '600',
                                                    textTransform: 'capitalize'
                                                }}>
                                                    {template.isCustom ? 'Custom' : template.category.replace('_', ' ')}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleUseTemplate(template);
                                                }}
                                                style={{
                                                    flex: 1,
                                                    padding: '8px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: 'white',
                                                    background: '#2563eb',
                                                    border: 'none',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <i className="fa-solid fa-inbox" style={{ marginRight: '6px' }}></i>
                                                Use Template
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleCopyTemplate(template);
                                                }}
                                                style={{
                                                    padding: '8px 12px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: '#6b7280',
                                                    background: 'white',
                                                    border: '1px solid #d1d5db',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <i className="fa-solid fa-copy"></i>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Template Detail Modal */}
                {selectedTemplate && (
                    <div
                        onClick={() => setSelectedTemplate(null)}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0, 0, 0, 0.7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '20px'
                        }}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                background: 'white',
                                borderRadius: '12px',
                                maxWidth: '600px',
                                width: '100%',
                                maxHeight: '80vh',
                                overflow: 'auto',
                                padding: '24px'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '20px' }}>
                                <div style={{ fontSize: '48px' }}>{selectedTemplate.emoji}</div>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                                        {selectedTemplate.title}
                                    </h4>
                                    <p style={{ fontSize: '14px', color: '#6b7280' }}>
                                        {selectedTemplate.description}
                                    </p>
                                </div>
                            </div>

                            <div style={{
                                padding: '16px',
                                background: '#f9fafb',
                                borderRadius: '8px',
                                marginBottom: '20px',
                                fontSize: '14px',
                                lineHeight: '1.8',
                                whiteSpace: 'pre-wrap',
                                fontFamily: 'monospace',
                                color: '#374151'
                            }}>
                                {selectedTemplate.template}
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    onClick={() => {
                                        handleUseTemplate(selectedTemplate);
                                        setSelectedTemplate(null);
                                    }}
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
                                    <i className="fa-solid fa-inbox" style={{ marginRight: '8px' }}></i>
                                    Use This Template
                                </button>
                                <button
                                    onClick={() => {
                                        handleCopyTemplate(selectedTemplate);
                                        setSelectedTemplate(null);
                                    }}
                                    style={{
                                        padding: '12px 20px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        background: 'white',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <i className="fa-solid fa-copy"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
