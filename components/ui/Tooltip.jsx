'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Tooltip Component
 * Displays contextual information on hover
 */
export default function Tooltip({
    children,
    content,
    position = 'top',
    delay = 300,
}) {
    const [isVisible, setIsVisible] = useState(false);
    const timeoutRef = useRef(null);
    const triggerRef = useRef(null);

    const showTooltip = () => {
        timeoutRef.current = setTimeout(() => {
            setIsVisible(true);
        }, delay);
    };

    const hideTooltip = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        setIsVisible(false);
    };

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    const positions = {
        top: {
            tooltip: { bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: '8px' },
            initial: { opacity: 0, y: 5 },
            animate: { opacity: 1, y: 0 },
        },
        bottom: {
            tooltip: { top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: '8px' },
            initial: { opacity: 0, y: -5 },
            animate: { opacity: 1, y: 0 },
        },
        left: {
            tooltip: { right: '100%', top: '50%', transform: 'translateY(-50%)', marginRight: '8px' },
            initial: { opacity: 0, x: 5 },
            animate: { opacity: 1, x: 0 },
        },
        right: {
            tooltip: { left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: '8px' },
            initial: { opacity: 0, x: -5 },
            animate: { opacity: 1, x: 0 },
        },
    };

    const pos = positions[position];

    return (
        <div
            ref={triggerRef}
            style={{ position: 'relative', display: 'inline-flex' }}
            onMouseEnter={showTooltip}
            onMouseLeave={hideTooltip}
            onFocus={showTooltip}
            onBlur={hideTooltip}
        >
            {children}
            <AnimatePresence>
                {isVisible && content && (
                    <motion.div
                        initial={pos.initial}
                        animate={pos.animate}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        style={{
                            position: 'absolute',
                            ...pos.tooltip,
                            background: '#1f2937',
                            color: 'white',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '500',
                            whiteSpace: 'nowrap',
                            zIndex: 1000,
                            pointerEvents: 'none',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        }}
                    >
                        {content}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * InfoTip - Small "?" icon with tooltip
 */
export function InfoTip({ content, position = 'top' }) {
    return (
        <Tooltip content={content} position={position}>
            <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: '#e5e7eb',
                color: '#6b7280',
                fontSize: '10px',
                cursor: 'help',
                marginLeft: '4px',
            }}>
                <i className="fa-solid fa-question" />
            </span>
        </Tooltip>
    );
}
