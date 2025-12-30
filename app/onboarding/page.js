"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STEPS = [
    {
        id: 'challenge',
        title: "What's your biggest challenge?",
        subtitle: 'Help us personalize your experience',
        options: [
            { value: 'views', label: 'Getting more views', icon: 'fa-eye', color: '#2563eb' },
            { value: 'consistency', label: 'Staying consistent with uploads', icon: 'fa-calendar-check', color: '#7c3aed' },
            { value: 'ideas', label: 'Finding viral content ideas', icon: 'fa-lightbulb', color: '#f59e0b' },
            { value: 'seo', label: 'Optimizing titles & thumbnails', icon: 'fa-chart-line', color: '#10b981' },
            { value: 'analytics', label: 'Understanding my analytics', icon: 'fa-chart-pie', color: '#ec4899' },
            { value: 'competition', label: 'Standing out from competitors', icon: 'fa-trophy', color: '#ef4444' }
        ]
    },
    {
        id: 'niche',
        title: "What's your content niche?",
        subtitle: "We'll tailor recommendations to your space",
        options: [
            { value: 'tech', label: 'Tech & Software', icon: 'fa-microchip', color: '#2563eb' },
            { value: 'gaming', label: 'Gaming', icon: 'fa-gamepad', color: '#7c3aed' },
            { value: 'education', label: 'Education', icon: 'fa-graduation-cap', color: '#10b981' },
            { value: 'entertainment', label: 'Entertainment', icon: 'fa-film', color: '#f59e0b' },
            { value: 'lifestyle', label: 'Lifestyle & Vlog', icon: 'fa-heart', color: '#ec4899' },
            { value: 'business', label: 'Business & Finance', icon: 'fa-briefcase', color: '#6b7280' }
        ]
    },
    {
        id: 'goal',
        title: "What's your primary goal?",
        subtitle: "We'll focus your dashboard on what matters most",
        options: [
            { value: 'grow-subscribers', label: 'Grow my subscriber count', icon: 'fa-users', color: '#2563eb' },
            { value: 'increase-revenue', label: 'Increase revenue & sponsorships', icon: 'fa-dollar-sign', color: '#10b981' },
            { value: 'go-viral', label: 'Create viral content', icon: 'fa-fire', color: '#ef4444' },
            { value: 'improve-retention', label: 'Improve watch time & retention', icon: 'fa-clock', color: '#7c3aed' }
        ]
    }
];

export default function OnboardingPage() {
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState({});
    const [isCompleting, setIsCompleting] = useState(false);

    const step = STEPS[currentStep];
    const isLastStep = currentStep === STEPS.length - 1;
    const progress = ((currentStep + 1) / STEPS.length) * 100;

    const handleSelect = (value) => {
        setAnswers(prev => ({ ...prev, [step.id]: value }));
    };

    const handleNext = async () => {
        if (!answers[step.id]) return;

        if (isLastStep) {
            setIsCompleting(true);
            // Save preferences
            localStorage.setItem('onboarding_complete', 'true');
            localStorage.setItem('user_preferences', JSON.stringify(answers));

            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1000));

            router.push('/');
        } else {
            setCurrentStep(prev => prev + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #6B8DD6 100%)',
            padding: '20px',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Background decorations */}
            <div style={{
                position: 'absolute',
                top: '5%',
                right: '15%',
                width: '300px',
                height: '300px',
                background: 'rgba(255,255,255,0.08)',
                borderRadius: '50%',
                filter: 'blur(80px)'
            }}></div>
            <div style={{
                position: 'absolute',
                bottom: '15%',
                left: '10%',
                width: '400px',
                height: '400px',
                background: 'rgba(255,255,255,0.08)',
                borderRadius: '50%',
                filter: 'blur(100px)'
            }}></div>

            {/* Card */}
            <div style={{
                background: 'white',
                borderRadius: '24px',
                padding: '48px',
                width: '100%',
                maxWidth: '600px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                position: 'relative',
                zIndex: 1
            }}>
                {/* Progress Bar */}
                <div style={{ marginBottom: '40px' }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '12px'
                    }}>
                        <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>
                            Step {currentStep + 1} of {STEPS.length}
                        </span>
                        <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>
                            {Math.round(progress)}% complete
                        </span>
                    </div>
                    <div style={{
                        height: '6px',
                        background: '#e5e7eb',
                        borderRadius: '999px',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            height: '100%',
                            width: `${progress}%`,
                            background: 'linear-gradient(90deg, #2563eb 0%, #7c3aed 100%)',
                            borderRadius: '999px',
                            transition: 'width 0.3s ease'
                        }}></div>
                    </div>
                </div>

                {/* Question */}
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <h1 style={{
                        fontSize: '28px',
                        fontWeight: '700',
                        color: '#111827',
                        marginBottom: '8px'
                    }}>
                        {step.title}
                    </h1>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        {step.subtitle}
                    </p>
                </div>

                {/* Options */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px',
                    marginBottom: '32px'
                }}>
                    {step.options.map((option) => {
                        const isSelected = answers[step.id] === option.value;
                        return (
                            <button
                                key={option.value}
                                onClick={() => handleSelect(option.value)}
                                style={{
                                    padding: '20px 16px',
                                    background: isSelected ? `${option.color}10` : 'white',
                                    border: `2px solid ${isSelected ? option.color : '#e5e7eb'}`,
                                    borderRadius: '16px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '12px',
                                    transition: 'all 0.2s ease',
                                    transform: isSelected ? 'scale(1.02)' : 'scale(1)'
                                }}
                            >
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '12px',
                                    background: isSelected ? option.color : '#f3f4f6',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'background 0.2s ease'
                                }}>
                                    <i className={`fa-solid ${option.icon}`} style={{
                                        fontSize: '20px',
                                        color: isSelected ? 'white' : option.color
                                    }}></i>
                                </div>
                                <span style={{
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: isSelected ? option.color : '#374151',
                                    textAlign: 'center'
                                }}>
                                    {option.label}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px' }}>
                    {currentStep > 0 && (
                        <button
                            onClick={handleBack}
                            style={{
                                flex: 1,
                                padding: '14px',
                                fontSize: '15px',
                                fontWeight: '600',
                                color: '#374151',
                                background: 'white',
                                border: '2px solid #e5e7eb',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className="fa-solid fa-arrow-left"></i>
                            Back
                        </button>
                    )}
                    <button
                        onClick={handleNext}
                        disabled={!answers[step.id] || isCompleting}
                        style={{
                            flex: currentStep > 0 ? 2 : 1,
                            padding: '14px',
                            fontSize: '15px',
                            fontWeight: '600',
                            color: 'white',
                            background: !answers[step.id] || isCompleting
                                ? '#9ca3af'
                                : 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                            border: 'none',
                            borderRadius: '12px',
                            cursor: !answers[step.id] || isCompleting ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: !answers[step.id] || isCompleting ? 'none' : '0 4px 14px 0 rgba(37, 99, 235, 0.39)'
                        }}
                    >
                        {isCompleting ? (
                            <>
                                <i className="fa-solid fa-circle-notch fa-spin"></i>
                                Setting up your dashboard...
                            </>
                        ) : isLastStep ? (
                            <>
                                Get Started
                                <i className="fa-solid fa-rocket"></i>
                            </>
                        ) : (
                            <>
                                Continue
                                <i className="fa-solid fa-arrow-right"></i>
                            </>
                        )}
                    </button>
                </div>

                {/* Skip */}
                {!isLastStep && (
                    <button
                        onClick={() => {
                            localStorage.setItem('onboarding_complete', 'true');
                            router.push('/');
                        }}
                        style={{
                            width: '100%',
                            marginTop: '16px',
                            padding: '12px',
                            background: 'none',
                            border: 'none',
                            color: '#9ca3af',
                            fontSize: '14px',
                            cursor: 'pointer'
                        }}
                    >
                        Skip for now
                    </button>
                )}
            </div>
        </div>
    );
}
