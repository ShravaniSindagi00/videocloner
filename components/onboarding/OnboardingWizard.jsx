'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Storage } from '@/lib/storage';

const ONBOARDING_STEPS = [
    {
        id: 'welcome',
        title: 'Welcome to Channels Analytics!',
        subtitle: 'Let\'s get you set up in 2 minutes',
        description: 'Your AI-powered command center for creating viral content. We\'ll help you track competitors, find trends, and optimize your videos.',
        icon: 'fa-rocket',
        color: '#6366f1',
    },
    {
        id: 'channels',
        title: 'Track Your Competitors',
        subtitle: 'Step 1 of 3',
        description: 'Add YouTube channels in your niche to analyze their top-performing content. We\'ll detect patterns you can apply to your own videos.',
        icon: 'fa-user-group',
        color: '#3b82f6',
        action: 'Add a Channel',
        actionRoute: '/channels',
    },
    {
        id: 'connect',
        title: 'Connect Your Channel',
        subtitle: 'Step 2 of 3',
        description: 'Link your YouTube channel to unlock Channel Audit, personalized optimization tips, and AI-powered insights based on your real data.',
        icon: 'fa-link',
        color: '#22c55e',
        action: 'Connect YouTube',
        showAuth: true,
    },
    {
        id: 'explore',
        title: 'You\'re All Set! 🎉',
        subtitle: 'Step 3 of 3',
        description: 'Explore the dashboard to discover viral videos, generate content ideas, and plan your content calendar. Need help? Look for the (?) icons.',
        icon: 'fa-sparkles',
        color: '#f59e0b',
        action: 'Start Exploring',
        actionRoute: '/',
    },
];

export default function OnboardingWizard({ onComplete, onSkip }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [isVisible, setIsVisible] = useState(true);

    const step = ONBOARDING_STEPS[currentStep];
    const isFirstStep = currentStep === 0;
    const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;

    const handleNext = () => {
        if (isLastStep) {
            handleComplete();
        } else {
            setCurrentStep(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (!isFirstStep) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleComplete = () => {
        Storage.set('onboarding_completed', true);
        setIsVisible(false);
        setTimeout(() => onComplete?.(), 300);
    };

    const handleSkip = () => {
        Storage.set('onboarding_skipped', true);
        setIsVisible(false);
        setTimeout(() => onSkip?.(), 300);
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999,
                        padding: '20px',
                    }}
                >
                    <motion.div
                        key={step.id}
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ duration: 0.3 }}
                        style={{
                            background: 'white',
                            borderRadius: '24px',
                            maxWidth: '480px',
                            width: '100%',
                            padding: '40px',
                            textAlign: 'center',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        }}
                    >
                        {/* Progress Dots */}
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
                            {ONBOARDING_STEPS.map((_, i) => (
                                <div
                                    key={i}
                                    style={{
                                        width: i === currentStep ? '24px' : '8px',
                                        height: '8px',
                                        borderRadius: '4px',
                                        background: i === currentStep ? step.color : '#e5e7eb',
                                        transition: 'all 0.3s',
                                    }}
                                />
                            ))}
                        </div>

                        {/* Icon */}
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                            style={{
                                width: '80px',
                                height: '80px',
                                borderRadius: '20px',
                                background: `linear-gradient(135deg, ${step.color}20 0%, ${step.color}40 100%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 24px',
                            }}
                        >
                            <i className={`fa-solid ${step.icon}`} style={{ fontSize: '32px', color: step.color }} />
                        </motion.div>

                        {/* Subtitle */}
                        <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px', fontWeight: '500' }}>
                            {step.subtitle}
                        </div>

                        {/* Title */}
                        <h2 style={{
                            fontSize: '24px',
                            fontWeight: '700',
                            color: '#111827',
                            marginBottom: '16px',
                            lineHeight: 1.3,
                        }}>
                            {step.title}
                        </h2>

                        {/* Description */}
                        <p style={{
                            fontSize: '15px',
                            color: '#6b7280',
                            lineHeight: 1.7,
                            marginBottom: '32px',
                        }}>
                            {step.description}
                        </p>

                        {/* Actions */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <button
                                onClick={handleNext}
                                style={{
                                    width: '100%',
                                    padding: '14px 24px',
                                    background: step.color,
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontSize: '15px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    transition: 'all 0.2s',
                                }}
                            >
                                {isLastStep ? 'Get Started' : 'Continue'}
                                <i className="fa-solid fa-arrow-right" />
                            </button>

                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                {!isFirstStep ? (
                                    <button
                                        onClick={handlePrev}
                                        style={{
                                            padding: '10px 16px',
                                            background: 'none',
                                            color: '#6b7280',
                                            border: 'none',
                                            fontSize: '14px',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <i className="fa-solid fa-arrow-left" style={{ marginRight: '6px' }} />
                                        Back
                                    </button>
                                ) : <div />}

                                <button
                                    onClick={handleSkip}
                                    style={{
                                        padding: '10px 16px',
                                        background: 'none',
                                        color: '#9ca3af',
                                        border: 'none',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                    }}
                                >
                                    Skip for now
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// Hook to check if onboarding should be shown
export function useOnboarding() {
    const [shouldShow, setShouldShow] = useState(false);

    useEffect(() => {
        const completed = Storage.get('onboarding_completed', false);
        const skipped = Storage.get('onboarding_skipped', false);
        setShouldShow(!completed && !skipped);
    }, []);

    const resetOnboarding = () => {
        Storage.remove('onboarding_completed');
        Storage.remove('onboarding_skipped');
        setShouldShow(true);
    };

    return { shouldShow, resetOnboarding };
}
