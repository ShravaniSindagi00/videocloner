import { AIAgent } from './ai-agent';
import Mustache from 'mustache';

/**
 * Script Pipeline
 * Handles the logic of inferring intent, injecting context, and structuring scripts.
 */
export const ScriptPipeline = {
    /**
     * Generates a high-quality video script.
     * @param {Object} input
     * @param {string} input.topic - Topic from user
     * @param {string} [input.type='Script'] - Script, Hook, or Outline
     * @param {string} [input.length='Medium'] - Short, Medium, Long
     * @param {string} [input.tone='Conversational'] - Custom tone
     * @param {Object} [input.context] - Silent data injection (keywords, trends, outliers)
     */
    async generateScript({ topic, type, length, tone, userStyle, context }) {
        // Fetch custom prompt context from API
        const dbPrompt = await this._fetchPrompt('script_system_context');
        const systemPrompt = this._buildSystemPrompt(type, length, tone, userStyle, context, dbPrompt);

        // Optional: Fetch a specialized polisher prompt if it exists
        const polisherPrompt = await this._fetchPrompt('script_polisher_context') ||
            "You are a viral video specialist. Your goal is to take the drafted script and polish it for maximum retention. Focus on a stronger hook, smoother transitions, and a clear call to action. Keep the original language and tone.";

        try {
            const finalScript = await AIAgent.performMultiStepReasoning({
                userPrompt: topic,
                steps: [
                    {
                        role: 'Drafter',
                        systemPrompt: systemPrompt
                    },
                    {
                        role: 'Polisher',
                        systemPrompt: polisherPrompt
                    }
                ]
            });

            return this._parseOutput(finalScript);
        } catch (error) {
            console.error('ScriptPipeline Error:', error);
            throw error;
        }
    },

    async _fetchPrompt(slug) {
        try {
            // In server-side Next.js, absolute URLs are required for fetch.
            // Using localhost as fallback for development.
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
            const response = await fetch(`${baseUrl}/api/prompt?slug=${slug}`);
            if (!response.ok) return null;
            const data = await response.json();
            return data.prompt || data.content || data.prompt_text || null;
        } catch (err) {
            console.error('Fetch Prompt Error:', err);
            return null;
        }
    },

    /**
     * Builds the system prompt using a template from the database or a hardcoded fallback.
     */
    _buildSystemPrompt(type, length, tone, userStyle, context, dbPrompt) {
        const variables = {
            type: type || 'Script',
            length: length || 'Medium',
            tone: tone || 'Conversational',
            userStyle: userStyle || '',
            keywords: context?.keywords?.join(', ') || 'None',
            trends: context?.trends?.join(', ') || 'None',
            outliers: context?.outliers?.map(o => o.title).join('; ') || 'None'
        };

        // If we have a prompt from the database, render it with Mustache
        if (dbPrompt) {
            try {
                console.log('Mustache Render:', "\n\n\n-----------", Mustache.render(dbPrompt, variables));
                return Mustache.render(dbPrompt, variables);
            } catch (err) {
                console.error('Mustache Render Error:', err);
                // Fall back to hardcoded if rendering fails
            }
        }
    },


    _parseOutput(output) {
        // For now, return as is, but could be structured into an array of objects
        return output;
    }
};
