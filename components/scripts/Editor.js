'use client';

import { useMemo, useState } from 'react';
import EditorHeader from './EditorHeader';
import EditorContent from './EditorContent';
import EditorToolbar from './EditorToolbar';

export default function Editor({ content, onContentChange }) {
    const [isHovered, setIsHovered] = useState(false);

    const wordCount = useMemo(() => {
        return content.trim().split(/\s+/).filter(Boolean).length;
    }, [content]);

    return (
        <div
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                maxWidth: '48rem',
                marginLeft: 'auto',
                marginRight: 'auto',
                backgroundColor: 'white',
                borderRadius: '0.75rem',
                border: '1px solid #e5e7eb', // border-gray-200
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                height: 'calc(100vh - 250px)',
                position: 'relative',
                transition: 'all 150ms',
                boxShadow: isHovered
                    ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' // shadow-md
                    : '0 1px 2px 0 rgba(0, 0, 0, 0.05)' // shadow-sm
            }}
        >
            <EditorHeader wordCount={wordCount} />
            <EditorContent value={content} onChange={(e) => onContentChange(e.target.value)} />
            <EditorToolbar />
        </div>
    );
}
