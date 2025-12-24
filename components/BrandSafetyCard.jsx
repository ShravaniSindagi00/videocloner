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
        let color = 'bg-green-100 text-green-700';
        let icon = 'fa-shield-check';

        if (score < 40) {
            level = 'RISKY';
            color = 'bg-red-100 text-red-700';
            icon = 'fa-triangle-exclamation';
        } else if (score < 80) {
            level = 'CAUTION';
            color = 'bg-amber-100 text-amber-700';
            icon = 'fa-shield-halved';
        }

        return { score, level, color, icon, risks };
    }, [channel, video]);

    if (!video && !channel) return null;

    return (
        <div className={`rounded-lg p-3 flex items-center gap-3 ${safetyData.color} bg-opacity-50 border border-current border-opacity-20`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-white bg-opacity-60 text-xl`}>
                <i className={`fa-solid ${safetyData.icon}`}></i>
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm uppercase tracking-wider">{safetyData.level} CANDIDATE</h4>
                    <span className="font-bold text-lg">{safetyData.score}/100</span>
                </div>

                {safetyData.risks.length > 0 ? (
                    <ul className="text-xs mt-1 list-disc pl-4 opacity-90">
                        {safetyData.risks.map((r, i) => (
                            <li key={i}>{r.msg}</li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-xs opacity-90">No visible brand risks detected.</p>
                )}
            </div>
        </div>
    );
}
