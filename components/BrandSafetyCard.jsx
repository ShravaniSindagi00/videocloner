'use client';

import { useMemo } from 'react';

export default function BrandSafetyCard({ channel, video }) {
    // 1. Calculate Safety Score (Heuristic)
    // In a real app, this would use NLP on comments/captions.
    // We'll simulate based on metadata.

    const safetyData = useMemo(() => {
        let score = 95; // Default start high
        let risks = [];

        const title = (video?.title || channel?.name || '').toLowerCase();
        const description = (video?.description || channel?.bio || '').toLowerCase();

        // Check 1: Sensitive Keywords (Simulated)
        const sensitiveWords = ['death', 'kill', 'hate', 'fight', 'scam', 'crypto', 'gamble'];
        let wordCount = 0;
        sensitiveWords.forEach(word => {
            if (title.includes(word) || description.includes(word)) {
                wordCount++;
            }
        });

        if (wordCount > 0) {
            score -= (wordCount * 15);
            risks.push({ type: 'Content', msg: 'Contains sensitive keywords' });
        }

        // Check 2: Engagement Anomalies (Botting risk)
        if (video) {
            const views = video.views || 0;
            const likes = video.metrics?.likes || 0;
            const engagementRate = views > 0 ? (likes / views) * 100 : 0;

            if (views > 10000 && engagementRate < 0.1) {
                score -= 20;
                risks.push({ type: 'Engagement', msg: 'Suspiciously low engagement (Botting?)' });
            }
        }

        // Check 3: Channel Age/Consistency (Mocked for now as we might not have 'joinedAt')
        // const isNew = ...

        // Cap Score
        score = Math.max(0, Math.min(100, score));

        // Determine Level
        let level = 'SAFE';
        let theme = {
            background: 'rgba(220, 252, 231, 0.5)', // green-100 @ 50%
            color: '#15803d', // green-700
            borderColor: 'rgba(21, 128, 61, 0.2)' // green-700 @ 20%
        };
        // fa-shield-check is Pro only, employing fa-shield (free) as fallback
        let icon = 'fa-shield';

        if (score < 40) {
            level = 'RISKY';
            theme = {
                background: 'rgba(254, 226, 226, 0.5)', // red-100 @ 50%
                color: '#b91c1c', // red-700
                borderColor: 'rgba(185, 28, 28, 0.2)' // red-700 @ 20%
            };
            icon = 'fa-triangle-exclamation';

        } else if (score < 80) {
            level = 'CAUTION';
            theme = {
                background: 'rgba(254, 243, 199, 0.5)', // amber-100 @ 50%
                color: '#b45309', // amber-700
                borderColor: 'rgba(180, 83, 9, 0.2)' // amber-700 @ 20%
            };
            icon = 'fa-shield-halved';
        }

        return { score, level, theme, icon, risks };
    }, [channel, video]);

    if (!video && !channel) return null;

    const styles = {
        container: {
            borderRadius: '0.5rem',
            padding: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: safetyData.theme.background,
            color: safetyData.theme.color,
            border: `1px solid ${safetyData.theme.borderColor}`,
        },
        iconWrapper: {
            width: '2.5rem',
            height: '2.5rem',
            borderRadius: '9999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            fontSize: '1.25rem',
            flexShrink: 0,
        },
        content: {
            flex: 1,
            minWidth: 0,
        },
        header: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
        },
        label: {
            fontWeight: 700,
            fontSize: '0.875rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            margin: 0,
        },
        score: {
            fontWeight: 700,
            fontSize: '1.125rem',
        },
        risksList: {
            fontSize: '0.75rem',
            marginTop: '0.25rem',
            paddingLeft: '1rem',
            opacity: 0.9,
            listStyleType: 'disc',
            margin: '0.25rem 0 0 0',
        },
        noRisksText: {
            fontSize: '0.75rem',
            opacity: 0.9,
            margin: 0,
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.iconWrapper}>
                <i className={`fa-solid ${safetyData.icon}`}></i>
            </div>

            <div style={styles.content}>
                <div style={styles.header}>
                    <h4 style={styles.label}>{safetyData.level} CANDIDATE</h4>
                    <span style={styles.score}>{safetyData.score}/100</span>
                </div>

                {safetyData.risks.length > 0 ? (
                    <ul style={styles.risksList}>
                        {safetyData.risks.map((r, i) => (
                            <li key={i}>{r.msg}</li>
                        ))}
                    </ul>
                ) : (
                    <p style={styles.noRisksText}>No visible brand risks detected.</p>
                )}
            </div>
        </div>
    );
}
