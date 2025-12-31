/**
 * Keyword Extractor
 * Extracts key topics from script text for keyword suggestion lookup
 */

// Common stop words to filter out
const STOP_WORDS = new Set([
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
    'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how',
    'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
    'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too',
    'very', 'just', 'can', 'now', 'also', 'like', 'get', 'got', 'going',
    'video', 'today', 'gonna', 'lets', 'let', 'show', 'know', 'think', 'want',
    'really', 'actually', 'basically', 'literally', 'right', 'okay', 'well',
    'make', 'made', 'thing', 'things', 'way', 'ways', 'time', 'times'
]);

export class KeywordExtractor {

    /**
     * Quick rule-based extraction (no API cost)
     * Extracts key phrases based on frequency and patterns
     */
    static extractTopics(scriptText) {
        if (!scriptText || scriptText.length < 50) {
            return [];
        }

        // Normalize text
        const text = scriptText.toLowerCase()
            .replace(/[^\w\s]/g, ' ')  // Remove punctuation
            .replace(/\s+/g, ' ')       // Normalize whitespace
            .trim();

        const words = text.split(' ');
        const frequency = {};
        const bigrams = {};

        // Count single words
        words.forEach((word, i) => {
            if (word.length > 3 && !STOP_WORDS.has(word) && !/^\d+$/.test(word)) {
                frequency[word] = (frequency[word] || 0) + 1;
            }

            // Count bigrams (two-word phrases)
            if (i < words.length - 1) {
                const nextWord = words[i + 1];
                if (word.length > 2 && nextWord.length > 2 &&
                    !STOP_WORDS.has(word) && !STOP_WORDS.has(nextWord)) {
                    const bigram = `${word} ${nextWord}`;
                    bigrams[bigram] = (bigrams[bigram] || 0) + 1;
                }
            }
        });

        // Get top single words
        const topWords = Object.entries(frequency)
            .filter(([_, count]) => count >= 2) // Mentioned at least twice
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([word]) => word);

        // Get top bigrams that appear more than once
        const topBigrams = Object.entries(bigrams)
            .filter(([_, count]) => count >= 2)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([phrase]) => phrase);

        // Combine and dedupe (prefer bigrams over single words if they contain the word)
        const results = [...topBigrams];

        topWords.forEach(word => {
            const inBigram = topBigrams.some(bg => bg.includes(word));
            if (!inBigram) {
                results.push(word);
            }
        });

        return results.slice(0, 5);
    }

    /**
     * Extract topics from title (usually more focused than script)
     */
    static extractFromTitle(title) {
        if (!title) return [];

        const text = title.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const words = text.split(' ')
            .filter(w => w.length > 3 && !STOP_WORDS.has(w));

        // For titles, just return the meaningful words as potential topics
        return words.slice(0, 3);
    }

    /**
     * Combine user-provided topic with extracted topics
     */
    static combineTopics(userTopic, scriptText, title) {
        const topics = [];

        // User topic gets priority
        if (userTopic && userTopic.trim()) {
            topics.push(userTopic.trim().toLowerCase());
        }

        // Add title-based topics
        const titleTopics = this.extractFromTitle(title);
        titleTopics.forEach(t => {
            if (!topics.includes(t)) topics.push(t);
        });

        // Add script-based topics
        const scriptTopics = this.extractTopics(scriptText);
        scriptTopics.forEach(t => {
            if (!topics.includes(t)) topics.push(t);
        });

        return topics.slice(0, 5); // Max 5 topics to query
    }
}
