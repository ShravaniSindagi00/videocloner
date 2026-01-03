
import { ModelRouter } from './model-router';

export const ScriptGenerator = {
    /**
     * Generate a full script based on a blueprint
     */
    async generateFromBlueprint(blueprint, userContext) {
        const { niche, topic, audience } = userContext;
        const structure = blueprint.scenes.map(s =>
            `[Scene ${s.sceneNumber}: ${s.type.toUpperCase()}] (${s.durationSeconds}s)
             Role: ${s.whyItWorks}
             Original Context: ${s.description}`
        ).join('\n');

        const prompt = `
            You are a viral scriptwriter for short-form video (YouTube Shorts/Reels).
            Your goal is to write a script for the niche: "${niche}" targeting "${audience}".
            Topic: "${topic}"

            Use the following PROVEN STRUCTURE derived from a viral video:
            ${structure}

            INSTRUCTIONS:
            1. Strictly follow the scene structure and timing.
            2. Match the "Role" of each scene (e.g. if it's a Hook, write a Hook).
            3. Adaptation: Keep the pacing but completely change the content to match the new topic.
            4. Tone: High energy, concise, conversational.
            
            Output Format (Markdown Table):
            | Scene | Time | Visual Cue | Script (Spoken Word) |
            |-------|------|------------|----------------------|
            ...
        `;

        try {
            return await ModelRouter.generate('script', prompt);
        } catch (error) {
            console.error("Script Generation Error:", error);
            throw error;
        }
    },

    /**
     * Generate 3 Hook Variations
     */
    async generateHooks(blueprint, userContext) {
        const { niche, topic } = userContext;
        const hookScene = blueprint.scenes.find(s => s.type === 'hook') || blueprint.scenes[0];

        const prompt = `
            Analyze this viral hook structure: "${hookScene.description}" (${hookScene.whyItWorks}).
            
            Generate 3 viral hook variations for a video about "${topic}" in the "${niche}" niche.
            Apply the same psychological trigger (e.g. Curiosity Gap, Negativity Bias).
            
            Output JSON: ["Hook 1", "Hook 2", "Hook 3"]
        `;

        const result = await ModelRouter.generate('script', prompt, { maxOutputTokens: 500 });
        // Parse JSON if possible, else return raw text
        try {
            const match = result.match(/\[.*\]/s);
            if (match) return JSON.parse(match[0]);
        } catch (e) { }
        return [result];
    }
};
