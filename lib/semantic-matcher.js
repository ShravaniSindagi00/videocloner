/**
 * Semantic Matcher using Gemini Embeddings
 * 
 * "Dimension: 768" means each piece of text is converted into a vector
 * of 768 numbers. These numbers represent the *meaning* of the text.
 * Similar texts have similar vectors (close in 768-dimensional space).
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export const SemanticMatcher = {
    /**
     * Get embedding vector for a text
     */
    async getEmbedding(text) {
        if (!text || text.length < 10) {
            console.log('[SemanticMatcher] Text too short for embedding');
            return null;
        }

        // Truncate if too long (max ~2000 chars for efficiency)
        const truncated = text.substring(0, 2000);

        console.log('[SemanticMatcher] Generating embedding for:', truncated.substring(0, 50) + '...');

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${GEMINI_API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        model: 'models/text-embedding-004',
                        content: { parts: [{ text: truncated }] }
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                console.error('[SemanticMatcher] Embedding API error:', response.status, error);
                return null;
            }

            const data = await response.json();
            const embedding = data.embedding?.values;

            if (embedding) {
                console.log('[SemanticMatcher] Got embedding, dimension:', embedding.length);
                return embedding;
            }
            return null;
        } catch (e) {
            console.error('[SemanticMatcher] Embedding fetch error:', e.message);
            return null;
        }
    },

    /**
     * Calculate cosine similarity between two vectors
     * Returns a value between 0 (no similarity) and 1 (identical)
     */
    cosineSimilarity(vecA, vecB) {
        if (!vecA || !vecB || vecA.length !== vecB.length) {
            console.log('[SemanticMatcher] Invalid vectors for comparison');
            return 0;
        }

        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }

        const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
        console.log('[SemanticMatcher] Cosine similarity:', similarity.toFixed(4));
        return similarity;
    },

    /**
     * Compare two texts semantically
     * Returns { score: 0-100, isMatch: boolean }
     */
    async compare(textA, textB, threshold = 0.7) {
        console.log('[SemanticMatcher] Comparing texts...');
        console.log('[SemanticMatcher] Text A length:', textA?.length || 0);
        console.log('[SemanticMatcher] Text B length:', textB?.length || 0);

        const [embA, embB] = await Promise.all([
            this.getEmbedding(textA),
            this.getEmbedding(textB)
        ]);

        if (!embA || !embB) {
            console.log('[SemanticMatcher] Could not generate embeddings, falling back to 0');
            return { score: 0, isMatch: false };
        }

        const similarity = this.cosineSimilarity(embA, embB);
        const score = Math.round(similarity * 100);

        console.log('[SemanticMatcher] Final score:', score, '%, threshold:', threshold * 100, '%');

        return {
            score,
            isMatch: similarity >= threshold
        };
    }
};
