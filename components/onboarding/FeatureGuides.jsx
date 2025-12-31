'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Storage } from '@/lib/storage';

/**
 * Feature Spotlight Component
 * Shows a pulsing indicator on new features with dismissible tooltip
 */
export function FeatureSpotlight({ children, featureId, content, position = 'bottom' }) {
    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);

    useEffect(() => {
        const dismissed = Storage.get(`spotlight_${featureId}_dismissed`, false);
        setIsDismissed(dismissed);
        if (!dismissed) {
            // Show after a small delay for page load
            const timer = setTimeout(() => setIsVisible(true), 500);
            return () => clearTimeout(timer);
        }
    }, [featureId]);

    const handleDismiss = () => {
        Storage.set(`spotlight_${featureId}_dismissed`, true);
        setIsDismissed(true);
        setIsVisible(false);
    };

    const positions = {
        top: { bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: '12px' },
        bottom: { top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: '12px' },
        left: { right: '100%', top: '50%', transform: 'translateY(-50%)', marginRight: '12px' },
        right: { left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: '12px' },
    };

    if (isDismissed) return children;

    return (
        <div style={{ position: 'relative', display: 'inline-flex' }}>
            {children}

            {/* Pulse Indicator */}
            {!isDismissed && (
                <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    style={{
                        position: 'absolute',
                        top: '-4px',
                        right: '-4px',
                        width: '12px',
                        height: '12px',
                        background: '#3b82f6',
                        borderRadius: '50%',
                        border: '2px solid white',
                        boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.3)',
                    }}
                />
            )}

            {/* Spotlight Tooltip */}
            <AnimatePresence>
                {isVisible && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        style={{
                            position: 'absolute',
                            ...positions[position],
                            background: '#1f2937',
                            color: 'white',
                            padding: '12px 16px',
                            borderRadius: '10px',
                            fontSize: '13px',
                            lineHeight: 1.5,
                            maxWidth: '240px',
                            zIndex: 1000,
                            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.2)',
                        }}
                    >
                        <div style={{ marginBottom: '8px' }}>{content}</div>
                        <button
                            onClick={handleDismiss}
                            style={{
                                background: 'rgba(255, 255, 255, 0.2)',
                                border: 'none',
                                color: 'white',
                                padding: '4px 12px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: '500',
                                cursor: 'pointer',
                            }}
                        >
                            Got it!
                        </button>
                        {/* Arrow */}
                        <div
                            style={{
                                position: 'absolute',
                                width: '10px',
                                height: '10px',
                                background: '#1f2937',
                                transform: 'rotate(45deg)',
                                ...(position === 'bottom' && { top: '-5px', left: 'calc(50% - 5px)' }),
                                ...(position === 'top' && { bottom: '-5px', left: 'calc(50% - 5px)' }),
                                ...(position === 'left' && { right: '-5px', top: 'calc(50% - 5px)' }),
                                ...(position === 'right' && { left: '-5px', top: 'calc(50% - 5px)' }),
                            }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * Context Help Component
 * Small (?) button that shows help content on click
 */
export function ContextHelp({ content, title }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div style={{ position: 'relative', display: 'inline-flex' }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: isOpen ? '#3b82f6' : '#e5e7eb',
                    color: isOpen ? 'white' : '#6b7280',
                    border: 'none',
                    fontSize: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s',
                }}
            >
                <i className="fa-solid fa-question" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <div
                            onClick={() => setIsOpen(false)}
                            style={{
                                position: 'fixed',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                zIndex: 999,
                            }}
                        />

                        {/* Popover */}
                        <motion.div
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 5 }}
                            style={{
                                position: 'absolute',
                                top: '100%',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                marginTop: '8px',
                                background: 'white',
                                borderRadius: '10px',
                                padding: '16px',
                                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                                border: '1px solid #e5e7eb',
                                width: '280px',
                                zIndex: 1000,
                            }}
                        >
                            {title && (
                                <div style={{
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#111827',
                                    marginBottom: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                }}>
                                    <i className="fa-solid fa-lightbulb" style={{ color: '#f59e0b' }} />
                                    {title}
                                </div>
                            )}
                            <div style={{
                                fontSize: '13px',
                                color: '#6b7280',
                                lineHeight: 1.6,
                            }}>
                                {content}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * Guided Walkthrough - Step-by-step feature tour
 */
export function GuidedWalkthrough({ steps, onComplete }) {
    const [currentStep, setCurrentStep] = useState(0);
    const step = steps[currentStep];

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            onComplete?.();
        }
    };

    return (
        <div style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: 'white',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
            border: '1px solid #e5e7eb',
            width: '320px',
            zIndex: 1000,
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
            }}>
                <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>
                    Step {currentStep + 1} of {steps.length}
                </span>
                <button
                    onClick={onComplete}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: '#9ca3af',
                        cursor: 'pointer',
                        fontSize: '16px',
                    }}
                >
                    <i className="fa-solid fa-xmark" />
                </button>
            </div>

            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                {step.title}
            </h4>
            <p style={{ fontSize: '13px', color: '#6b7280', lineHeight: 1.5, marginBottom: '16px' }}>
                {step.content}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Progress dots */}
                <div style={{ display: 'flex', gap: '4px' }}>
                    {steps.map((_, i) => (
                        <div
                            key={i}
                            style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: i === currentStep ? '#3b82f6' : '#e5e7eb',
                            }}
                        />
                    ))}
                </div>

                <button
                    onClick={handleNext}
                    style={{
                        padding: '8px 16px',
                        background: '#3b82f6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: '500',
                        cursor: 'pointer',
                    }}
                >
                    {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
                </button>
            </div>
        </div>
    );
}
