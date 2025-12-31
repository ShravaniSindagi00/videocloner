import { AIAgent } from './ai-agent';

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
        const systemPrompt = this._buildSystemPrompt(type, length, tone, userStyle, context);

        try {
            const output = await AIAgent.generate({
                systemPrompt,
                userPrompt: topic,
            });
            return this._parseOutput(output);
        } catch (error) {
            console.error('ScriptPipeline Error:', error);
            throw error;
        }
    },

    _buildSystemPrompt(type, length, tone, userStyle, context) {
        let contextPart = '';
        if (context) {
            contextPart = `
USER ENVIRONMENT CONTEXT:
- Recent Keywords: ${context.keywords?.join(', ') || 'None'}
- Trending Topics: ${context.trends?.join(', ') || 'None'}
- Top Performing Outliers (Reference): ${context.outliers?.map(o => o.title).join('; ') || 'None'}
`;
        }

        let styleInstruction = '';
        if (userStyle) {
            styleInstruction = `
User-Defined Style Override:
"${userStyle}"
IMPORTANT: You MUST adopt this specific persona/voice for the entire script.
`;
        }

        return `
You are a world-class AI Video Script Architect. Your specialty is viral YouTube and social media content.
Your goal is to generate a ${type} (${length} length) in a ${tone} tone.

${styleInstruction}

CORE MISSIONS:
1. Infer Intent: Detect if the user wants to educate, entertain, tell a story, or provide commentary.
2. Infer Audience: Determine if the audience is beginner or advanced based on the topic complexity.
3. Structure: 
   - [HOOK]: High stakes, open a curiosity gap, or identify a problem.
   - [CONTEXT]: Orient the viewer, build credibility.
   - [VALUE]: The meat of the video. Actionable, engaging, and dense with value.
   - [RETENTION]: Use "open loops" and pacing to keep people watching.
   - [CTA]: Natural, low-friction call to action.

STYLE GUIDELINES:
- Conversational & Spoken: Write exactly how people talk. No corporate jargon or blog-like fluff.
- Pacing: Use short, punchy sentences. 
- Authenticity: Sound like a human, not a robot.

${contextPart}

OUTPUT FORMAT:
Return the result in clear markdown sections:
### [SECTION NAME]
Content...
### [SECTION NAME]
Content...
...and so on.
`;
    },

    _parseOutput(output) {
        // For now, return as is, but could be structured into an array of objects
        return output;
    }
};
