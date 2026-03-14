"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveOnboardingData } from "@/lib/user-onboarding";

const CREATOR_TYPES = [
    { value: 'ugc_creator', label: 'UGC Creator' },
    { value: 'influencer', label: 'Influencer' },
    { value: 'brand', label: 'Brand' },
    { value: 'agency', label: 'Agency' }
];

const NICHES = [
    { value: 'tech', label: 'Tech & Software', icon: 'fa-microchip' },
    { value: 'gaming', label: 'Gaming', icon: 'fa-gamepad' },
    { value: 'education', label: 'Education', icon: 'fa-graduation-cap' },
    { value: 'entertainment', label: 'Entertainment', icon: 'fa-film' },
    { value: 'lifestyle', label: 'Lifestyle & Vlog', icon: 'fa-heart' },
    { value: 'business', label: 'Business & Finance', icon: 'fa-briefcase' },
    { value: 'fitness', label: 'Fitness & Health', icon: 'fa-dumbbell' },
    { value: 'beauty', label: 'Beauty & Fashion', icon: 'fa-spa' },
    { value: 'food', label: 'Food & Cooking', icon: 'fa-utensils' },
    { value: 'travel', label: 'Travel', icon: 'fa-plane' },
    { value: 'music', label: 'Music', icon: 'fa-music' },
    { value: 'other', label: 'Other', icon: 'fa-ellipsis' }
];

const STEPS = [
    { id: 'basics', title: 'Your Profile', subtitle: "Let's start with your details" },
    { id: 'socials', title: 'Connect Your Socials', subtitle: 'Add at least one social link' },
    { id: 'niche', title: 'Your Niche', subtitle: "We'll tailor recommendations for you" }
];

export default function OnboardingPage() {
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(0);
    const [isCompleting, setIsCompleting] = useState(false);
    const [error, setError] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        creatorType: 'ugc_creator',
        tiktokUrl: '',
        instagramUrl: '',
        twitterUrl: '',
        niche: ''
    });

    const step = STEPS[currentStep];
    const isLastStep = currentStep === STEPS.length - 1;
    const progress = ((currentStep + 1) / STEPS.length) * 100;

    const updateField = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setError('');
    };

    const validateStep = () => {
        if (currentStep === 0) {
            if (!formData.firstName.trim()) return 'Please enter your first name';
            if (!formData.lastName.trim()) return 'Please enter your last name';
        }
        if (currentStep === 2) {
            if (!formData.niche) return 'Please select your niche';
        }
        return '';
    };

    const handleNext = async () => {
        const validationError = validateStep();
        if (validationError) {
            setError(validationError);
            return;
        }

        if (isLastStep) {
            setIsCompleting(true);
            setError('');

            try {
                await saveOnboardingData({
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    creatorType: formData.creatorType,
                    socialProfiles: {
                        tiktok: formData.tiktokUrl,
                        instagram: formData.instagramUrl,
                        twitter: formData.twitterUrl
                    },
                    niche: formData.niche,
                    interests: []
                });

                router.push('/');
            } catch (err) {
                setError('Something went wrong. Please try again.');
                setIsCompleting(false);
            }
        } else {
            setCurrentStep(prev => prev + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
            setError('');
        }
    };

    const handleSkip = () => {
        localStorage.setItem('onboarding_complete', 'true');
        router.push('/');
    };

    // Styles
    const styles = {
        container: {
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f9fafb',
            padding: '20px'
        },
        card: {
            background: 'white',
            borderRadius: '16px',
            padding: '40px',
            width: '100%',
            maxWidth: '580px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            border: '1px solid #e5e7eb'
        },
        stepHeader: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
            fontSize: '13px',
            color: '#6b7280'
        },
        progressBar: {
            height: '6px',
            background: '#e5e7eb',
            borderRadius: '999px',
            marginBottom: '32px',
            overflow: 'hidden'
        },
        progressFill: {
            height: '100%',
            background: 'linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)',
            borderRadius: '999px',
            transition: 'width 0.3s ease',
            width: `${progress}%`
        },
        iconWrapper: {
            width: '56px',
            height: '56px',
            borderRadius: '12px',
            background: '#eff6ff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px'
        },
        title: {
            fontSize: '24px',
            fontWeight: '700',
            color: '#111827',
            textAlign: 'center',
            marginBottom: '8px'
        },
        subtitle: {
            fontSize: '15px',
            color: '#6b7280',
            textAlign: 'center',
            marginBottom: '32px'
        },
        formGroup: {
            marginBottom: '20px'
        },
        label: {
            display: 'block',
            fontSize: '14px',
            fontWeight: '600',
            color: '#374151',
            marginBottom: '8px'
        },
        input: {
            width: '100%',
            padding: '12px 14px',
            fontSize: '15px',
            border: '1px solid #d1d5db',
            borderRadius: '10px',
            outline: 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            boxSizing: 'border-box'
        },
        inputFocus: {
            borderColor: '#2563eb',
            boxShadow: '0 0 0 3px rgba(37, 99, 235, 0.1)'
        },
        select: {
            width: '100%',
            padding: '12px 14px',
            fontSize: '15px',
            border: '1px solid #d1d5db',
            borderRadius: '10px',
            outline: 'none',
            background: 'white',
            cursor: 'pointer',
            boxSizing: 'border-box'
        },
        socialInputGroup: {
            marginBottom: '16px'
        },
        socialLabel: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '500',
            color: '#374151',
            marginBottom: '6px'
        },
        nicheGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
            marginBottom: '24px'
        },
        nicheCard: (isSelected) => ({
            padding: '16px 12px',
            borderRadius: '12px',
            border: `2px solid ${isSelected ? '#2563eb' : '#e5e7eb'}`,
            background: isSelected ? '#eff6ff' : 'white',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s'
        }),
        nicheIcon: (isSelected) => ({
            fontSize: '20px',
            color: isSelected ? '#2563eb' : '#9ca3af'
        }),
        nicheLabel: (isSelected) => ({
            fontSize: '13px',
            fontWeight: '600',
            color: isSelected ? '#2563eb' : '#374151',
            textAlign: 'center'
        }),
        error: {
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '20px',
            fontSize: '14px',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        },
        buttonRow: {
            display: 'flex',
            gap: '12px',
            marginTop: '8px'
        },
        backButton: {
            flex: 1,
            padding: '14px',
            fontSize: '15px',
            fontWeight: '600',
            color: '#374151',
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
        },
        nextButton: (disabled) => ({
            flex: currentStep > 0 ? 2 : 1,
            padding: '14px',
            fontSize: '15px',
            fontWeight: '600',
            color: 'white',
            background: disabled ? '#9ca3af' : 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
            border: 'none',
            borderRadius: '10px',
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.2s',
            boxShadow: disabled ? 'none' : '0 4px 14px rgba(37, 99, 235, 0.35)'
        }),
        skipButton: {
            width: '100%',
            marginTop: '16px',
            padding: '12px',
            background: 'none',
            border: 'none',
            color: '#9ca3af',
            fontSize: '14px',
            cursor: 'pointer'
        },
        stepDots: {
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            marginTop: '24px'
        },
        stepDot: (active) => ({
            width: active ? '24px' : '8px',
            height: '8px',
            borderRadius: '4px',
            background: active ? '#2563eb' : '#e5e7eb',
            transition: 'all 0.3s'
        })
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 0:
                return (
                    <>
                        <div style={styles.iconWrapper}>
                            <i className="fa-solid fa-user" style={{ fontSize: '24px', color: '#2563eb' }} />
                        </div>
                        <h1 style={styles.title}>{step.title}</h1>
                        <p style={styles.subtitle}>{step.subtitle}</p>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>First Name *</label>
                                <input
                                    type="text"
                                    value={formData.firstName}
                                    onChange={(e) => updateField('firstName', e.target.value)}
                                    placeholder="John"
                                    style={styles.input}
                                />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Last Name *</label>
                                <input
                                    type="text"
                                    value={formData.lastName}
                                    onChange={(e) => updateField('lastName', e.target.value)}
                                    placeholder="Doe"
                                    style={styles.input}
                                />
                            </div>
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>I am a... *</label>
                            <select
                                value={formData.creatorType}
                                onChange={(e) => updateField('creatorType', e.target.value)}
                                style={styles.select}
                            >
                                {CREATOR_TYPES.map(type => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </>
                );

            case 1:
                return (
                    <>
                        <div style={styles.iconWrapper}>
                            <i className="fa-solid fa-link" style={{ fontSize: '24px', color: '#2563eb' }} />
                        </div>
                        <h1 style={styles.title}>{step.title}</h1>
                        <p style={styles.subtitle}>{step.subtitle}</p>

                        <div style={styles.socialInputGroup}>
                            <label style={styles.socialLabel}>
                                <i className="fa-brands fa-tiktok" style={{ color: '#000' }} />
                                TikTok
                            </label>
                            <input
                                type="text"
                                value={formData.tiktokUrl}
                                onChange={(e) => updateField('tiktokUrl', e.target.value)}
                                placeholder="https://tiktok.com/@username"
                                style={styles.input}
                            />
                        </div>

                        <div style={styles.socialInputGroup}>
                            <label style={styles.socialLabel}>
                                <i className="fa-brands fa-instagram" style={{ color: '#E4405F' }} />
                                Instagram
                            </label>
                            <input
                                type="text"
                                value={formData.instagramUrl}
                                onChange={(e) => updateField('instagramUrl', e.target.value)}
                                placeholder="https://instagram.com/username"
                                style={styles.input}
                            />
                        </div>

                        <div style={styles.socialInputGroup}>
                            <label style={styles.socialLabel}>
                                <i className="fa-brands fa-x-twitter" style={{ color: '#000' }} />
                                Twitter / X
                            </label>
                            <input
                                type="text"
                                value={formData.twitterUrl}
                                onChange={(e) => updateField('twitterUrl', e.target.value)}
                                placeholder="https://x.com/username"
                                style={styles.input}
                            />
                        </div>

                        <p style={{ fontSize: '13px', color: '#9ca3af', marginTop: '8px' }}>
                            💡 We&apos;ll fetch your profile data to populate your dashboard. YouTube is connected separately via Channel Audit.
                        </p>
                    </>
                );

            case 2:
                return (
                    <>
                        <div style={styles.iconWrapper}>
                            <i className="fa-solid fa-bullseye" style={{ fontSize: '24px', color: '#2563eb' }} />
                        </div>
                        <h1 style={styles.title}>{step.title}</h1>
                        <p style={styles.subtitle}>{step.subtitle}</p>

                        <div style={styles.nicheGrid}>
                            {NICHES.map(niche => (
                                <div
                                    key={niche.value}
                                    style={styles.nicheCard(formData.niche === niche.value)}
                                    onClick={() => updateField('niche', niche.value)}
                                >
                                    <i
                                        className={`fa-solid ${niche.icon}`}
                                        style={styles.nicheIcon(formData.niche === niche.value)}
                                    />
                                    <span style={styles.nicheLabel(formData.niche === niche.value)}>
                                        {niche.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                );

            default:
                return null;
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                {/* Progress */}
                <div style={styles.stepHeader}>
                    <span>Step {currentStep + 1} of {STEPS.length}</span>
                    <span>{Math.round(progress)}% complete</span>
                </div>
                <div style={styles.progressBar}>
                    <div style={styles.progressFill} />
                </div>

                {/* Error */}
                {error && (
                    <div style={styles.error}>
                        <i className="fa-solid fa-circle-exclamation" />
                        {error}
                    </div>
                )}

                {/* Step Content */}
                {renderStepContent()}

                {/* Actions */}
                <div style={styles.buttonRow}>
                    {currentStep > 0 && (
                        <button onClick={handleBack} style={styles.backButton}>
                            <i className="fa-solid fa-arrow-left" />
                            Previous
                        </button>
                    )}
                    <button
                        onClick={handleNext}
                        disabled={isCompleting}
                        style={styles.nextButton(isCompleting)}
                    >
                        {isCompleting ? (
                            <>
                                <i className="fa-solid fa-circle-notch fa-spin" />
                                Setting up...
                            </>
                        ) : isLastStep ? (
                            <>
                                Get Started
                                <i className="fa-solid fa-arrow-right" />
                            </>
                        ) : (
                            <>
                                Next
                                <i className="fa-solid fa-arrow-right" />
                            </>
                        )}
                    </button>
                </div>

                {/* Skip */}
                {!isLastStep && (
                    <button onClick={handleSkip} style={styles.skipButton}>
                        Skip for now
                    </button>
                )}

                {/* Step Dots */}
                <div style={styles.stepDots}>
                    {STEPS.map((_, i) => (
                        <div key={i} style={styles.stepDot(i === currentStep)} />
                    ))}
                </div>
            </div>
        </div>
    );
}
