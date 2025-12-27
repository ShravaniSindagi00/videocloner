'use client';

import { useState } from 'react';
import { LABELS, suggestLabels, getLabelById } from '@/lib/labels';
import LabelBadge from './LabelBadge';

export default function LabelSelector({ selectedLabels = [], onChange, content = '' }) {
    const [showSuggestions, setShowSuggestions] = useState(true);
    const [activeType, setActiveType] = useState('all');

    const suggestions = suggestLabels(content, selectedLabels);
    const selectedIds = selectedLabels.map(l => l.id);

    const handleToggleLabel = (label) => {
        const isSelected = selectedIds.includes(label.id);

        if (isSelected) {
            onChange(selectedLabels.filter(l => l.id !== label.id));
        } else {
            onChange([...selectedLabels, { ...label, type: label.type || 'timing' }]);
        }
    };

    const handleAddSuggestion = (suggestion) => {
        if (!selectedIds.includes(suggestion.id)) {
            onChange([...selectedLabels, suggestion]);
        }
    };

    const types = [
        { id: 'all', name: 'All Labels' },
        { id: 'seasonal', name: 'Seasonal' },
        { id: 'holiday', name: 'Holidays' },
        { id: 'timing', name: 'Timing' },
        { id: 'contentType', name: 'Content Type' }
    ];

    const getLabelsToShow = () => {
        if (activeType === 'all') {
            return Object.entries(LABELS).flatMap(([type, labels]) =>
                labels.map(l => ({ ...l, type }))
            );
        }
        return (LABELS[activeType] || []).map(l => ({ ...l, type: activeType }));
    };

    return (
        <div style={{
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '16px'
        }}>
            {/* Selected Labels */}
            {selectedLabels.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', marginBottom: '8px', textTransform: 'uppercase' }}>
                        Selected Labels
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {selectedLabels.map(label => (
                            <LabelBadge
                                key={label.id}
                                labelId={label.id}
                                size="md"
                                onRemove={() => handleToggleLabel(label)}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '8px'
                    }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>
                            💡 Suggested Labels
                        </div>
                        <button
                            onClick={() => setShowSuggestions(false)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#9ca3af',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                        >
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {suggestions.slice(0, 3).map((suggestion, i) => (
                            <button
                                key={i}
                                onClick={() => handleAddSuggestion(suggestion)}
                                disabled={selectedIds.includes(suggestion.id)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '10px 12px',
                                    background: 'white',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '6px',
                                    cursor: selectedIds.includes(suggestion.id) ? 'not-allowed' : 'pointer',
                                    opacity: selectedIds.includes(suggestion.id) ? 0.5 : 1,
                                    textAlign: 'left'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '16px' }}>{suggestion.emoji}</span>
                                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                                        {suggestion.name}
                                    </span>
                                </div>
                                <div style={{ fontSize: '11px', color: '#9ca3af' }}>
                                    {suggestion.reason}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Type Tabs */}
            <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {types.map(type => (
                        <button
                            key={type.id}
                            onClick={() => setActiveType(type.id)}
                            style={{
                                padding: '6px 12px',
                                fontSize: '12px',
                                fontWeight: '600',
                                color: activeType === type.id ? 'white' : '#6b7280',
                                background: activeType === type.id ? '#2563eb' : 'white',
                                border: `1px solid ${activeType === type.id ? '#2563eb' : '#e5e7eb'}`,
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            {type.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Label Grid */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {getLabelsToShow().map(label => {
                    const isSelected = selectedIds.includes(label.id);
                    return (
                        <button
                            key={label.id}
                            onClick={() => handleToggleLabel(label)}
                            style={{
                                padding: '8px 12px',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: isSelected ? 'white' : '#374151',
                                background: isSelected ? label.color : 'white',
                                border: `1px solid ${isSelected ? label.color : '#e5e7eb'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <span>{label.emoji}</span>
                            <span>{label.name}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
