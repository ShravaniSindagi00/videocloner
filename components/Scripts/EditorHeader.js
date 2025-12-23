import { useState } from 'react';

export default function EditorHeader({ wordCount = 0 }) {
    return (
        <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #f3f4f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'white'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: '#3b82f6' }}>
                    <i className="fa-solid fa-file-lines"></i>
                </span>
                <span style={{ fontWeight: 500, fontSize: '0.875rem', color: '#1f2937' }}>Write the script</span>
                <ReloadButton />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: '#6b7280', fontSize: '0.875rem' }}>
                <span>{wordCount} Words</span>
                <div style={{ display: 'flex', gap: '0.75rem', borderLeft: '1px solid #e5e7eb', paddingLeft: '1rem' }}>
                    <ActionButton icon="fa-regular fa-copy" />
                    <ActionButton icon="fa-solid fa-arrow-rotate-left" />
                    <ActionButton icon="fa-solid fa-arrow-rotate-right" />
                    <ActionButton icon="fa-solid fa-download" />
                </div>
            </div>
        </div>
    );
}

function ReloadButton() {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <span
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                color: isHovered ? '#4b5563' : '#9ca3af',
                cursor: 'pointer',
                transition: 'color 150ms'
            }}
        >
            <i className="fa-solid fa-rotate"></i>
        </span>
    );
}

function ActionButton({ icon }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <button
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                color: isHovered ? '#1f2937' : 'inherit',
                transition: 'color 150ms',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit'
            }}
        >
            <i className={icon}></i>
        </button>
    );
}
