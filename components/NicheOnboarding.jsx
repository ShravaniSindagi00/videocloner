'use client';

import { useState } from 'react';
import { UserProfile, NICHE_CATEGORIES, INTEREST_TAGS } from '@/lib/user-profile';

/**
 * NicheOnboarding - Shown to new users to collect their niche and interests
 */
export default function NicheOnboarding({ onComplete }) {
    const [selectedNiche, setSelectedNiche] = useState('');
    const [customNiche, setCustomNiche] = useState('');
    const [selectedInterests, setSelectedInterests] = useState([]);
    const [step, setStep] = useState(1); // 1: niche, 2: interests

    const availableInterests = selectedNiche
        ? (INTEREST_TAGS[selectedNiche] || INTEREST_TAGS.other)
        : [];

    const toggleInterest = (interest) => {
        setSelectedInterests(prev =>
            prev.includes(interest)
                ? prev.filter(i => i !== interest)
                : [...prev, interest]
        );
    };

    const handleSubmit = () => {
        const nicheLabel = selectedNiche === 'other'
            ? customNiche
            : NICHE_CATEGORIES.find(n => n.id === selectedNiche)?.label || selectedNiche;

        UserProfile.set({
            niche: selectedNiche,
            nicheLabel: nicheLabel,
            interests: selectedInterests,
            createdAt: new Date().toISOString()
        });

        onComplete?.();
    };

    const styles = {
        overlay: {
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
        },
        modal: {
            background: 'white',
            borderRadius: '24px',
            padding: '40px',
            maxWidth: '560px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
        },
        header: {
            textAlign: 'center',
            marginBottom: '32px'
        },
        title: {
            fontSize: '28px',
            fontWeight: '800',
            color: '#111827',
            marginBottom: '8px'
        },
        subtitle: {
            color: '#6b7280',
            fontSize: '16px'
        },
        nicheGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '12px',
            marginBottom: '24px'
        },
        nicheCard: (selected) => ({
            padding: '16px',
            borderRadius: '12px',
            border: selected ? '2px solid #2563eb' : '1px solid #e5e7eb',
            background: selected ? '#eff6ff' : 'white',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            transition: 'all 0.15s'
        }),
        nicheIcon: (selected) => ({
            fontSize: '20px',
            color: selected ? '#2563eb' : '#9ca3af'
        }),
        nicheLabel: (selected) => ({
            fontSize: '14px',
            fontWeight: '600',
            color: selected ? '#1d4ed8' : '#374151'
        }),
        interestGrid: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '32px'
        },
        interestTag: (selected) => ({
            padding: '10px 18px',
            borderRadius: '20px',
            border: selected ? '2px solid #2563eb' : '1px solid #e5e7eb',
            background: selected ? '#eff6ff' : 'white',
            color: selected ? '#1d4ed8' : '#4b5563',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.15s'
        }),
        customInput: {
            width: '100%',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            fontSize: '14px',
            marginTop: '12px',
            outline: 'none'
        },
        buttonRow: {
            display: 'flex',
            gap: '12px',
            justifyContent: 'flex-end'
        },
        backButton: {
            padding: '12px 24px',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            background: 'white',
            color: '#4b5563',
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer'
        },
        nextButton: {
            padding: '12px 32px',
            borderRadius: '12px',
            border: 'none',
            background: '#2563eb',
            color: 'white',
            fontSize: '15px',
            fontWeight: '700',
            cursor: 'pointer',
            opacity: 1
        },
        nextButtonDisabled: {
            opacity: 0.5,
            cursor: 'not-allowed'
        },
        stepIndicator: {
            display: 'flex',
            gap: '8px',
            justifyContent: 'center',
            marginBottom: '24px'
        },
        stepDot: (active) => ({
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: active ? '#2563eb' : '#e5e7eb'
        })
    };

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <div style={styles.stepIndicator}>
                    <div style={styles.stepDot(step === 1)}></div>
                    <div style={styles.stepDot(step === 2)}></div>
                </div>

                {step === 1 && (
                    <>
                        <div style={styles.header}>
                            <div style={styles.title}>What&apos;s your niche?</div>
                            <div style={styles.subtitle}>
                                Help us personalize your daily content ideas
                            </div>
                        </div>

                        <div style={styles.nicheGrid}>
                            {NICHE_CATEGORIES.map(niche => (
                                <div
                                    key={niche.id}
                                    style={styles.nicheCard(selectedNiche === niche.id)}
                                    onClick={() => setSelectedNiche(niche.id)}
                                >
                                    <i className={`fa-solid ${niche.icon}`} style={styles.nicheIcon(selectedNiche === niche.id)}></i>
                                    <span style={styles.nicheLabel(selectedNiche === niche.id)}>{niche.label}</span>
                                </div>
                            ))}
                        </div>

                        {selectedNiche === 'other' && (
                            <input
                                type="text"
                                placeholder="Enter your niche..."
                                value={customNiche}
                                onChange={(e) => setCustomNiche(e.target.value)}
                                style={styles.customInput}
                            />
                        )}

                        <div style={styles.buttonRow}>
                            <button
                                onClick={() => setStep(2)}
                                disabled={!selectedNiche || (selectedNiche === 'other' && !customNiche)}
                                style={{
                                    ...styles.nextButton,
                                    ...(!selectedNiche || (selectedNiche === 'other' && !customNiche) ? styles.nextButtonDisabled : {})
                                }}
                            >
                                Next <i className="fa-solid fa-arrow-right" style={{ marginLeft: '8px' }}></i>
                            </button>
                        </div>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div style={styles.header}>
                            <div style={styles.title}>What interests you?</div>
                            <div style={styles.subtitle}>
                                Select topics you want ideas about (optional)
                            </div>
                        </div>

                        <div style={styles.interestGrid}>
                            {availableInterests.map(interest => (
                                <div
                                    key={interest}
                                    style={styles.interestTag(selectedInterests.includes(interest))}
                                    onClick={() => toggleInterest(interest)}
                                >
                                    {selectedInterests.includes(interest) && (
                                        <i className="fa-solid fa-check" style={{ marginRight: '6px', fontSize: '12px' }}></i>
                                    )}
                                    {interest}
                                </div>
                            ))}
                        </div>

                        <div style={styles.buttonRow}>
                            <button onClick={() => setStep(1)} style={styles.backButton}>
                                <i className="fa-solid fa-arrow-left" style={{ marginRight: '8px' }}></i> Back
                            </button>
                            <button onClick={handleSubmit} style={styles.nextButton}>
                                <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: '8px' }}></i>
                                Get My Ideas
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
