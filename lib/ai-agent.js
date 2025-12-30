import { getGeminiModel } from './gemini';

/**
 * AI Agent Wrapper
 * Abstraction layer for different AI models (Gemini, OpenAI, etc.)
 */
export const AIAgent = {
    /**
     * Generates content using the configured model.
     * @param {Object} options 
     * @param {string} options.systemPrompt - Role and context instructions
     * @param {string} options.userPrompt - The specific task/topic
     * @param {string} [options.provider='gemini'] - Preferred AI provider
     */
    async generate({ systemPrompt, userPrompt, provider = 'gemini' }) {
        if (provider === 'gemini') {
            try {
                const fullPrompt = `${systemPrompt}\n\nUSER TOPIC:\n${userPrompt}`;
                const model = getGeminiModel(); // Use default from lib/gemini.js
                const result = await model.generateContent(fullPrompt);
                const response = await result.response;
                return response.text();
            } catch (error) {
                console.error('CRITICAL AIAgent (Gemini) Error:', error);
                throw error;
            }
        }

        // Future: Add OpenAI here
        // if (provider === 'openai') { ... }

        throw new Error(`Provider ${provider} not implemented`);
    }
};
