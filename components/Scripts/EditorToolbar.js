import { useState } from 'react';

export default function EditorToolbar() {
    return (
        <div style={{
            position: 'absolute',
            bottom: '24px',
            left: '24px',
            right: '24px',
            zIndex: 10
        }}>
            <div style={{
                backgroundColor: 'white',
                borderRadius: '0.75rem',
                padding: '0.5rem',
                border: '1px solid #e5e7eb',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
            }}>
                <input
                    type="text"
                    placeholder="What changes would you like to make?"
                    style={{
                        width: '100%',
                        backgroundColor: 'transparent',
                        color: '#1f2937',
                        padding: '0.75rem 1rem',
                        outline: 'none',
                        fontSize: '0.875rem',
                        marginBottom: '0.5rem',
                        border: 'none',
                        boxSizing: 'border-box'
                    }}
                />
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0 0.5rem 0.25rem 0.5rem'
                }}>
                    <div style={{
                        display: 'flex',
                        gap: '0.5rem',
                        flexWrap: 'wrap'
                    }}>
                        <ToolbarButton icon="fa-regular fa-paste" label="Paste" />
                        <ToolbarButton icon="fa-regular fa-image" label="Media" />
                        <ToolbarButton icon="fa-solid fa-ruler-horizontal" label="Length" />
                        <ToolbarButton icon="fa-solid fa-language" label="Translate" />
                        <ToolbarButton icon="fa-solid fa-rotate-right" label="Restart" />
                    </div>
                    <ApplyButton />
                </div>
            </div>

            <div style={{
                marginTop: '0.5rem',
                textAlign: 'center'
            }}>
                <p style={{
                    color: '#9ca3af',
                    fontSize: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.25rem',
                    margin: 0
                }}>
                    <span style={{ color: '#eab308' }}>💡</span> Tip: Click on the clock icon
                    on the top right of this card to restore a previous draft.
                </p>
            </div>
        </div>
    );
}

function ToolbarButton({ icon, label }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <button
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                color: isHovered ? '#1f2937' : '#6b7280',
                backgroundColor: isHovered ? '#f3f4f6' : 'transparent',
                fontSize: '0.75rem',
                padding: '0.375rem 0.75rem',
                borderRadius: '0.5rem',
                transition: 'all 150ms',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                border: 'none',
                cursor: 'pointer'
            }}
        >
            <i className={icon}></i> {label}
        </button>
    );
}

function ApplyButton() {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <button
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                backgroundColor: isHovered ? '#2563eb' : '#3b82f6',
                color: 'white',
                fontSize: '0.75rem',
                padding: '0.375rem 1rem',
                borderRadius: '0.5rem',
                fontWeight: 500,
                transition: 'background-color 150ms',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: 'none',
                cursor: 'pointer'
            }}
        >
            Apply edits
        </button>
    );
}
