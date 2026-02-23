import { useState } from 'react';

function NavButton({ active, onClick, children }) {
    const [isHovered, setIsHovered] = useState(false);

    const baseStyle = {
        padding: '8px 16px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: '#e5e7eb',
        borderRadius: '8px',
        background: 'white',
        cursor: 'pointer',
        fontSize: '13px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        transition: 'all 0.2s',
        color: '#374151',
    };

    const hoverStyle = {
        borderColor: '#7c3aed',
        color: '#7c3aed',
    };

    const activeStyle = {
        background: 'rgba(109, 40, 217, 0.08)',
        borderColor: '#7c3aed',
        color: '#7c3aed',
        fontWeight: 500,
    };

    const mergedStyle = {
        ...baseStyle,
        ...(isHovered ? hoverStyle : {}),
        ...(active ? activeStyle : {}),
    };

    return (
        <button
            style={mergedStyle}
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {children}
        </button>
    );
}

export default function VideoNavigation({ activeSection, setActiveSection }) {
    const containerStyle = {
        display: 'flex',
        gap: '8px',
        marginBottom: '24px',
        flexWrap: 'wrap',
        borderBottom: '1px solid #e5e7eb',
        paddingBottom: '16px',
        position: 'sticky',
        top: 0,
        backgroundColor: '#f9fafb',
        zIndex: 10,
        paddingTop: '16px',
    };

    const labelStyle = {
        fontSize: '14px',
        color: '#6b7280',
        marginRight: '8px',
        alignSelf: 'center',
    };

    return (
        <div style={containerStyle}>
            <span style={labelStyle}>Jump to:</span>
            <NavButton
                active={activeSection === 'actions'}
                onClick={() => setActiveSection('actions')}
            >
                <i className="fa-solid fa-wand-magic-sparkles"></i> Actions
            </NavButton>
            <NavButton
                active={activeSection === 'analysis'}
                onClick={() => setActiveSection('analysis')}
            >
                <i className="fa-solid fa-chart-line"></i> Analysis
            </NavButton>
            <NavButton
                active={activeSection === 'metrics'}
                onClick={() => setActiveSection('metrics')}
            >
                <i className="fa-solid fa-chart-simple"></i> Metrics
            </NavButton>
            <NavButton
                active={activeSection === 'description'}
                onClick={() => setActiveSection('description')}
            >
                <i className="fa-regular fa-file-lines"></i> Description
            </NavButton>
            <NavButton
                active={activeSection === 'transcript'}
                onClick={() => setActiveSection('transcript')}
            >
                <i className="fa-solid fa-microphone"></i> Transcript
            </NavButton>
{/* 
            <NavButton
                active={activeSection === 'cross-platform'}
                onClick={() => setActiveSection('cross-platform')}
            >
                <i className="fa-solid fa-share-nodes"></i> Cross-Platform
            </NavButton>
            */}
            <NavButton
                active={activeSection === 'dna'}
                onClick={() => setActiveSection('dna')}
            >
                <i className="fa-solid fa-dna"></i> Viral DNA
            </NavButton>
            {/* Add other tabs if needed */}
        </div>
    );
}