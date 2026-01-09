export const ContentMatcher = {
    /**
     * Calculate Jaccard Similarity between two texts
     * (Intersection / Union of unique word sets)
     */
    calculateSimilarity(textA, textB) {
        if (!textA || !textB) return 0;

        const setA = this.tokenize(textA);
        const setB = this.tokenize(textB);

        const intersection = new Set([...setA].filter(x => setB.has(x)));
        const union = new Set([...setA, ...setB]);

        if (union.size === 0) return 0;
        return intersection.size / union.size;
    },

    tokenize(text) {
        // Remove punctuation, lowercase, split by whitespace
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(w => w.length > 2); // Filter small words
        return new Set(words);
    },

    /**
     * Check if Match is valid based on threshold
     */
    isMatch(textA, textB, threshold = 0.3) {
        const score = this.calculateSimilarity(textA, textB);
        return {
            isMatch: score >= threshold,
            score: score
        };
    },

    /**
     * Calculate pacing (Words Per Minute)
     */
    calculatePacing(text, durationSeconds) {
        if (!text || !durationSeconds) return 0;
        const wordCount = text.split(/\s+/).length;
        const minutes = durationSeconds / 60;
        return Math.round(wordCount / minutes);
    }
};
