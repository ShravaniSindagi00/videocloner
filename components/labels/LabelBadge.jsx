'use client';

import { getLabelById } from '@/lib/labels';

export default function LabelBadge({ labelId, size = 'sm', showEmoji = true, onRemove }) {
    const label = getLabelById(labelId);

    if (!label) return null;

    const sizes = {
        xs: { padding: '2px 6px', fontSize: '10px' },
        sm: { padding: '4px 8px', fontSize: '11px' },
        md: { padding: '6px 12px', fontSize: '13px' },
        lg: { padding: '8px 16px', fontSize: '14px' }
    };

    const style = sizes[size];

    return (
        <span
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: style.padding,
                fontSize: style.fontSize,
                fontWeight: '600',
                color: 'white',
                background: label.color,
                borderRadius: '6px',
                whiteSpace: 'nowrap'
            }}
        >
            {showEmoji && <span>{label.emoji}</span>}
            <span>{label.name}</span>
            {onRemove && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(labelId);
                    }}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        padding: '0 0 0 4px',
                        fontSize: style.fontSize,
                        opacity: 0.8,
                        lineHeight: 1
                    }}
                >
                    ×
                </button>
            )}
        </span>
    );
}
