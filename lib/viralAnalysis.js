'use client';

/**
 * Viral Analysis Library
 * Provides real analysis functions for ViralDNA component
 */

// Emotional trigger words that indicate high-engagement potential
const EMOTIONAL_TRIGGERS = {
    curiosity: ['secret', 'hidden', 'revealed', 'truth', 'actually', 'really', 'surprising', 'shocking', 'unbelievable', 'incredible'],
    urgency: ['now', 'today', 'immediately', 'quick', 'fast', 'hurry', 'limited', 'before', 'stop', 'wait'],
    negative: ['never', 'worst', 'mistake', 'wrong', 'bad', 'avoid', 'don\'t', 'stop', 'fail', 'terrible'],
    positive: ['best', 'amazing', 'awesome', 'perfect', 'ultimate', 'top', 'greatest', 'incredible', 'love', 'beautiful'],
    numbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'first', 'second', 'third', 'one', 'two', 'three'],
    personal: ['you', 'your', 'i', 'my', 'me', 'we', 'our']
};

// Common viral title patterns
const VIRAL_PATTERNS = [
    { pattern: /how\s+to/i, name: 'How-To Format', boost: 10 },
    { pattern: /\d+\s+(ways|tips|tricks|reasons|things)/i, name: 'Listicle', boost: 15 },
    { pattern: /why\s+/i, name: 'Explainer', boost: 8 },
    { pattern: /\?$/, name: 'Question Hook', boost: 12 },
    { pattern: /!$/, name: 'Excitement', boost: 5 },
    { pattern: /vs\.?|versus/i, name: 'Comparison', boost: 10 },
    { pattern: /in\s+\d+\s+(minutes?|hours?|days?|seconds?)/i, name: 'Time Promise', boost: 12 },
    { pattern: /(don't|never|stop|avoid)/i, name: 'Negative Hook', boost: 8 },
    { pattern: /(shocking|unbelievable|incredible|insane)/i, name: 'Emotion Bait', boost: 7 },
];

/**
 * Analyze a video's hook (title) effectiveness
 */
export function analyzeHook(title, description = '') {
    const result = {
        score: 50, // Start at neutral
        breakdown: [],
        triggers: [],
        patterns: [],
        suggestions: []
    };

    if (!title) return result;

    const titleLower = title.toLowerCase();
    const words = title.split(/\s+/);

    // 1. Title Length Analysis (optimal: 6-12 words)
    if (words.length >= 6 && words.length <= 12) {
        result.score += 10;
        result.breakdown.push({ factor: 'Optimal Length', impact: '+10', good: true });
    } else if (words.length < 4) {
        result.score -= 5;
        result.breakdown.push({ factor: 'Too Short', impact: '-5', good: false });
        result.suggestions.push('Consider adding 2-3 more descriptive words');
    } else if (words.length > 15) {
        result.score -= 5;
        result.breakdown.push({ factor: 'Too Long', impact: '-5', good: false });
        result.suggestions.push('Try shortening to under 12 words');
    }

    // 2. Emotional Trigger Detection
    Object.entries(EMOTIONAL_TRIGGERS).forEach(([category, triggerWords]) => {
        triggerWords.forEach(trigger => {
            if (titleLower.includes(trigger)) {
                result.triggers.push({ word: trigger, category });
            }
        });
    });

    if (result.triggers.length > 0) {
        const triggerBoost = Math.min(20, result.triggers.length * 5);
        result.score += triggerBoost;
        result.breakdown.push({
            factor: `Emotional Triggers (${result.triggers.length})`,
            impact: `+${triggerBoost}`,
            good: true
        });
    } else {
        result.suggestions.push('Add emotional words like "secret", "amazing", or "you"');
    }

    // 3. Pattern Detection
    VIRAL_PATTERNS.forEach(({ pattern, name, boost }) => {
        if (pattern.test(title)) {
            result.patterns.push(name);
            result.score += boost;
            result.breakdown.push({ factor: name, impact: `+${boost}`, good: true });
        }
    });

    // 4. Personal Pronouns (engagement boost)
    const hasPersonal = EMOTIONAL_TRIGGERS.personal.some(p => titleLower.includes(p));
    if (hasPersonal) {
        result.score += 5;
        result.breakdown.push({ factor: 'Personal Address', impact: '+5', good: true });
    }

    // 5. All Caps Penalty
    if (title === title.toUpperCase() && title.length > 10) {
        result.score -= 10;
        result.breakdown.push({ factor: 'All Caps', impact: '-10', good: false });
        result.suggestions.push('Avoid all caps - it can feel spammy');
    }

    // 6. Number in Title (listicles perform well)
    if (/\d/.test(title)) {
        result.score += 8;
        result.breakdown.push({ factor: 'Contains Number', impact: '+8', good: true });
    }

    // Cap score at 100
    result.score = Math.min(100, Math.max(0, result.score));

    return result;
}

/**
 * Generate dynamic viral ingredients based on video data
 */
export function analyzeViralIngredients(video, channelMedian = 0) {
    const ingredients = [];

    if (!video) return ingredients;

    // 1. Title Optimization
    const hookAnalysis = analyzeHook(video.title);
    if (hookAnalysis.score >= 70) {
        ingredients.push({
            id: 'strong-hook',
            title: 'Strong Hook',
            description: `Title scores ${hookAnalysis.score}/100 with ${hookAnalysis.patterns.length} viral patterns`,
            icon: 'fa-bullseye',
            color: '#10b981',
            detected: true
        });
    }

    // 2. High Engagement Rate
    const engagement = video.metrics?.engagement ||
        (video.views > 0 ? ((video.likes + video.comments) / video.views) : 0);

    if (engagement > 0.05) {
        ingredients.push({
            id: 'high-engagement',
            title: 'High Engagement Rate',
            description: `${(engagement * 100).toFixed(1)}% engagement (likes + comments / views)`,
            icon: 'fa-heart',
            color: '#ec4899',
            detected: true
        });
    }

    // 3. Viral Multiplier
    const multiplier = parseFloat(video.metrics?.multiplier || 0);
    if (multiplier >= 2) {
        ingredients.push({
            id: 'viral-multiplier',
            title: 'Viral Performance',
            description: `${multiplier}x above channel median views`,
            icon: 'fa-fire',
            color: '#f59e0b',
            detected: true
        });
    }

    // 4. Growth Velocity
    if (video.publishedAt) {
        const daysOld = Math.max(1, Math.floor((Date.now() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24)));
        const velocity = Math.round(video.views / daysOld);

        if (velocity > 10000) {
            ingredients.push({
                id: 'fast-growth',
                title: 'Rapid Growth',
                description: `${velocity.toLocaleString()} views per day average`,
                icon: 'fa-rocket',
                color: '#3b82f6',
                detected: true
            });
        }
    }

    // 5. Optimal Publishing Time (Weekend/Evening)
    if (video.publishedAt) {
        const pubDate = new Date(video.publishedAt);
        const day = pubDate.getDay();
        const hour = pubDate.getHours();

        const isWeekend = day === 0 || day === 6;
        const isPrimeTime = hour >= 18 && hour <= 21;

        if (isWeekend || isPrimeTime) {
            ingredients.push({
                id: 'optimal-timing',
                title: 'Strategic Timing',
                description: `Published ${isWeekend ? 'on weekend' : ''} ${isPrimeTime ? 'during prime time (6-9 PM)' : ''}`.trim(),
                icon: 'fa-clock',
                color: '#8b5cf6',
                detected: true
            });
        }
    }

    // 6. Emotional Triggers in Title
    const analysis = analyzeHook(video.title);
    if (analysis.triggers.length >= 2) {
        const categories = [...new Set(analysis.triggers.map(t => t.category))];
        ingredients.push({
            id: 'emotional-hooks',
            title: 'Emotional Hooks',
            description: `Uses ${categories.join(', ')} triggers`,
            icon: 'fa-face-grin-stars',
            color: '#06b6d4',
            detected: true
        });
    }

    // Add "not detected" placeholders if few ingredients
    const potentialIngredients = [
        { id: 'strong-hook', title: 'Strong Hook', description: 'Optimize title for better engagement', icon: 'fa-bullseye', color: '#9ca3af' },
        { id: 'high-engagement', title: 'High Engagement', description: 'Needs >5% engagement rate', icon: 'fa-heart', color: '#9ca3af' },
        { id: 'optimal-timing', title: 'Strategic Timing', description: 'Try publishing on weekends or evenings', icon: 'fa-clock', color: '#9ca3af' },
    ];

    potentialIngredients.forEach(potential => {
        if (!ingredients.find(i => i.id === potential.id)) {
            ingredients.push({ ...potential, detected: false });
        }
    });

    return ingredients.slice(0, 6); // Max 6 ingredients
}

/**
 * Generate "Why It Went Viral" summary
 */
export function generateViralSummary(video, ingredients) {
    const reasons = [];

    const hookAnalysis = analyzeHook(video.title);

    // Hook quality
    if (hookAnalysis.score >= 70) {
        if (hookAnalysis.patterns.length > 0) {
            reasons.push(`Uses "${hookAnalysis.patterns[0]}" title format`);
        }
        if (hookAnalysis.triggers.length > 0) {
            const topTriggers = hookAnalysis.triggers.slice(0, 2).map(t => t.word);
            reasons.push(`Strong emotional hooks (${topTriggers.join(', ')})`);
        }
    }

    // Engagement
    const engagement = video.metrics?.engagement ||
        (video.views > 0 ? ((video.likes + video.comments) / video.views) : 0);
    if (engagement > 0.05) {
        reasons.push(`${(engagement * 100).toFixed(1)}% engagement rate (above average)`);
    }

    // Timing
    if (video.publishedAt) {
        const pubDate = new Date(video.publishedAt);
        const day = pubDate.getDay();
        const hour = pubDate.getHours();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

        if (day === 0 || day === 6 || (hour >= 18 && hour <= 21)) {
            reasons.push(`Published on ${dayNames[day]} at ${hour > 12 ? hour - 12 : hour} ${hour >= 12 ? 'PM' : 'AM'}`);
        }
    }

    // Multiplier
    const multiplier = parseFloat(video.metrics?.multiplier || 0);
    if (multiplier >= 2) {
        reasons.push(`Performed ${multiplier}x above channel average`);
    }

    // Fallback
    if (reasons.length === 0) {
        reasons.push('Multiple factors contributed to this video\'s success');
    }

    return {
        headline: reasons.length >= 3 ? 'Strong viral formula detected!' : 'Moderate viral potential',
        reasons: reasons.slice(0, 4),
        hookScore: hookAnalysis.score,
        hookSuggestions: hookAnalysis.suggestions
    };
}

/**
 * Extract key patterns from a viral video for replication
 */
export function extractReplicationData(video) {
    const hookAnalysis = analyzeHook(video.title);

    return {
        titleStructure: hookAnalysis.patterns[0] || 'Standard',
        emotionalTriggers: hookAnalysis.triggers.map(t => t.word),
        publishDay: video.publishedAt ? new Date(video.publishedAt).getDay() : null,
        publishHour: video.publishedAt ? new Date(video.publishedAt).getHours() : null,
        wordCount: video.title.split(/\s+/).length,
        hasNumber: /\d/.test(video.title),
        hasQuestion: /\?/.test(video.title),
        topic: extractTopic(video.title),
    };
}

/**
 * Simple topic extraction from title
 */
export function extractTopic(title) {
    const stopWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because', 'until', 'while', 'this', 'that', 'these', 'those', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its', 'they', 'them', 'their'];

    const words = title.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 2 && !stopWords.includes(w));

    // Return top 2-3 keywords as topic
    return words.slice(0, 3).join(' ') || 'General Content';
}

export const ViralAnalysis = {
    analyzeHook,
    analyzeViralIngredients,
    generateViralSummary,
    extractReplicationData,
    extractTopic
};
