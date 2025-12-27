// Text analysis utilities for prediction engine

export function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 0);
}

const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
    'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
    'to', 'was', 'will', 'with', 'you', 'your', 'i', 'my', 'me'
]);

export function removeStopWords(tokens) {
    return tokens.filter(token => !STOP_WORDS.has(token));
}

export function jaccardSimilarity(set1, set2) {
    const s1 = new Set(set1);
    const s2 = new Set(set2);

    const intersection = new Set([...s1].filter(x => s2.has(x)));
    const union = new Set([...s1, ...s2]);

    return union.size === 0 ? 0 : intersection.size / union.size;
}

export function cosineSimilarity(vec1, vec2) {
    const dotProduct = vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
    const mag1 = Math.sqrt(vec1.reduce((sum, val) => sum + val * val, 0));
    const mag2 = Math.sqrt(vec2.reduce((sum, val) => sum + val * val, 0));

    return mag1 === 0 || mag2 === 0 ? 0 : dotProduct / (mag1 * mag2);
}

export function extractKeywords(text, topN = 10) {
    const tokens = tokenize(text);
    const filtered = removeStopWords(tokens);

    // Count frequencies
    const freq = {};
    filtered.forEach(token => {
        freq[token] = (freq[token] || 0) + 1;
    });

    // Sort by frequency
    return Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([word]) => word);
}

export function calculateTFIDF(documents) {
    // Calculate term frequency
    const tf = documents.map(doc => {
        const tokens = tokenize(doc);
        const freq = {};
        tokens.forEach(token => {
            freq[token] = (freq[token] || 0) + 1;
        });
        // Normalize by document length
        const total = tokens.length;
        Object.keys(freq).forEach(term => {
            freq[term] = freq[term] / total;
        });
        return freq;
    });

    // Calculate inverse document frequency
    const allTerms = new Set();
    documents.forEach(doc => {
        const tokens = new Set(tokenize(doc));
        tokens.forEach(term => allTerms.add(term));
    });

    const idf = {};
    allTerms.forEach(term => {
        const docsWithTerm = documents.filter(doc =>
            tokenize(doc).includes(term)
        ).length;
        idf[term] = Math.log(documents.length / (docsWithTerm + 1));
    });

    // Calculate TF-IDF
    return tf.map(docFreq => {
        const tfidf = {};
        Object.keys(docFreq).forEach(term => {
            tfidf[term] = docFreq[term] * (idf[term] || 0);
        });
        return tfidf;
    });
}
