
export const Explainability = {
    explain(variantA, variantB) {
        if (!variantA || !variantB) return '';

        const winner = variantA.metrics.engagement > variantB.metrics.engagement ? variantA : variantB;
        const loser = variantA === winner ? variantB : variantA;

        const ratio = (winner.metrics.engagement / (loser.metrics.engagement || 0.001)).toFixed(1);

        const explanations = [];

        // 1. Thumbnail Analysis
        if (winner.attributes?.hasFace && !loser.attributes?.hasFace) {
            explanations.push('a face-centric thumbnail');
        } else if (winner.attributes?.dominantColor !== loser.attributes?.dominantColor) {
            // simplistic
        }

        // 2. Platform Nuances
        if (winner.platform === 'tiktok' && loser.platform === 'instagram') {
            explanations.push('TikTok\'s higher average organic reach');
        }

        // 3. Timing (Simulated)
        const timeDiff = new Date(winner.publishedAt) - new Date(loser.publishedAt);
        if (Math.abs(timeDiff) > 3600000) { // > 1 hour
            const earlier = timeDiff < 0;
            explanations.push(`an ${earlier ? 'earlier' : 'optimized'} posting time`);
        }

        // 4. Caption/Title
        if (winner.title.length < loser.title.length * 0.6) {
            explanations.push('a more concise caption');
        }

        if (explanations.length === 0) {
            explanations.push('higher algorithmic affinity');
        }

        return `The ${winner.platform} version received ${ratio}x higher engagement. Likely contributors were ${explanations.join(' and ')}.`;
    }
};
