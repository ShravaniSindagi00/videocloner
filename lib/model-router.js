
// Model Router & Cost Control
// Handles LLM selection and cost tracking

const MODELS = {
    FAST: 'gemini-2.0-flash-exp', // For classification, basic tasks
    CREATIVE: 'gemini-2.0-flash-exp', // For script generation (using flash for speed/cost in v1)
    PREMIUM: 'gemini-1.5-pro'      // For complex reasoning (future)
};

const COSTS = {
    [MODELS.FAST]: { input: 0.10, output: 0.40 }, // per 1M tokens (mock pricing)
    [MODELS.PREMIUM]: { input: 3.50, output: 10.50 }
};

export const ModelRouter = {
    /**
     * Route a prompt to the appropriate model
     * @param {string} task - 'classification' | 'script' | 'analysis'
     * @param {string} prompt 
     * @param {Object} options - { temperature, maxOutputTokens }
     */
    async generate(task, prompt, options = {}) {
        const model = this.selectModel(task);
        const config = this.getTaskConfig(task, options);

        // Track usage (mock)
        this.trackCost(model, prompt.length, 500); // Estimate output

        try {
            const response = await fetch('/api/gemini/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    modelName: model,
                    ...config
                })
            });

            const data = await response.json();
            if (!data.success) throw new Error(data.error || 'Generation failed');

            return data.content || data.data; // Handle various API response formats

        } catch (error) {
            console.error(`ModelRouter Error (${task}):`, error);
            throw error;
        }
    },

    selectModel(task) {
        switch (task) {
            case 'script': return MODELS.CREATIVE; // Use creative model
            case 'why_it_works': return MODELS.FAST;
            case 'classification': return MODELS.FAST;
            default: return MODELS.FAST;
        }
    },

    getTaskConfig(task, customOptions) {
        const defaults = {
            temperature: 0.7,
            maxOutputTokens: 1000
        };

        if (task === 'classification') {
            defaults.temperature = 0.0; // Deterministic
        } else if (task === 'script') {
            defaults.temperature = 0.8; // Creative
            defaults.maxOutputTokens = 2048;
        }

        return { ...defaults, ...customOptions };
    },

    trackCost(model, inputChars, outputChars) {
        // Simple mock tracker - in prod, write to DB
        // 1 token ~= 4 chars
        const inTokens = inputChars / 4;
        const outTokens = outputChars / 4;
        const cost = (inTokens * COSTS[MODELS.FAST].input + outTokens * COSTS[MODELS.FAST].output) / 1000000;

        // console.log(`[Cost] ${model}: ~$${cost.toFixed(6)}`);
    }
};
