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

    /**
     * NEW: Refines an existing script based on user instructions
     * @param {Object} input
     * @param {string} input.topic - Original topic
     * @param {string} input.originalScript - The script to be edited
     * @param {string} input.instruction - User instruction for changes
     * @param {string} [input.language='English'] - Script language
     */
    async asyncRefineScript({ topic, originalScript, instruction, language = 'English' }) {
        const systemPrompt = `You are an elite video script editor. Your task is to refine an existing script based on specific instructions.
        
        CRITICAL RULES:
        1. Maintain the established [VISUAL: Description | Duration: Xs | Type] format.
        2. Keep the professional tone and Emotional Arc structure unless asked to change it.
        3. You MUST respond in ${language}.
        4. Focus ONLY on the requested changes.
        5. Output ONLY the updated script. No meta-commentary.`;

        const userPrompt = `
        TOPIC: ${topic}
        ORIGINAL SCRIPT:
        ${originalScript}
        
        USER INSTRUCTION:
        "${instruction}"
        
        Please apply the changes now while keeping the visual markers and structural formatting.
        `.trim();

        try {
            const refinedScript = await AIAgent.generate({
                systemPrompt,
                userPrompt,
                provider: 'gemini',
                modelName: 'gemini-2.5-flash',
                temperature: 0.5 // Lower temperature for more precise edits
            });

            return this._parseOutput(refinedScript);
        } catch (error) {
            console.error('ScriptPipeline (Refinement) Error:', error);
            throw error;
        }
    },

    /**
     * NEW: Generates script from research and selected hook (multi-step workflow)
     * @param {Object} input
     * @param {string} input.topic - Original topic
     * @param {string} input.research - Research summary from Perplexity
     * @param {string} input.hook - Selected hook text
     * @param {string} [input.style='Conversational'] - Writing style
     * @param {string} [input.length='Medium'] - Script length
     * @param {string} [input.format='Story'] - Script format
     * @param {string} [input.language='English'] - Script language
     */
    async generateScriptFromResearch({ topic, research, hook, style, length, format, language = 'English' }) {
        const systemPrompt = this._buildResearchBasedPrompt(style, length, format, language);
        const userPrompt = this._buildResearchUserPrompt(topic, research, hook, language);

        try {
            // Multi-step generation: Outline -> Draft -> Polish
            const finalScript = await AIAgent.performMultiStepReasoning({
                userPrompt,
                steps: [
                    {
                        role: 'Outliner',
                        systemPrompt: `You are a video script outliner. Create a detailed 5-7 section outline for a viral video script in ${language}.
                        
                        Each section should have:
                        - Section name
                        - Key points to cover
                        - Retention strategy (why viewers stay)
                        
                        Format as markdown with clear sections.`
                    },
                    {
                        role: 'Drafter',
                        systemPrompt: systemPrompt
                    },
                    {
                        role: 'Polisher',
                        systemPrompt: `You are a viral video optimization specialist. Polish this script for MAXIMUM retention.
                        
                        CRITICAL: You MUST write everything in ${language}.

                        POLISH FOR:
                        1. **Emotional Pacing**: Ensure the Tension -> Discovery -> Climax arc is felt through the writing.
                        2. **Visual Consistency**: Ensure every [VISUAL] cue follows the \`[VISUAL: Description | Duration: Xs | Type]\` format.
                        3. **Transitions**: Smooth section changes with curiosity hooks.
                        4. **Engagement & Highlights**: Add pattern interrupts every 15-20 seconds. Identify the 2-3 most shocking or important facts and format them as highlighted callouts using the format:
                           > **FACT:** [The interesting fact here]
                           or 
                           > **KEY INSIGHT:** [The actionable insight here]
                           (DO NOT use emojis.)
                        5. **CTA**: Strong, clear call-to-action at the end.
                        
                        Keep the core content but make it MORE engaging and visually structured.`
                    }
                ]
            });

            return this._parseOutput(finalScript);
        } catch (error) {
            console.error('ScriptPipeline (Research-based) Error:', error);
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
    },

    /**
     * NEW: Builds system prompt for research-based script generation
     */
    _buildResearchBasedPrompt(style, length, format, language = 'English') {
        const lengthGuidelines = {
            'Short': '30-60 seconds (150-200 words)',
            'Medium': '60-120 seconds (200-350 words)',
            'Long': '2-5 minutes (350-700 words)'
        };

        return `You are an elite viral video scriptwriter. You create scripts for YouTube Shorts, TikTok, and Instagram Reels that achieve 70%+ average view duration.

CRITICAL: You MUST write the script in ${language}.

YOUR TASK:
Write a ${style || 'Conversational'} video script in the ${format || 'Story'} format.

TARGET LENGTH: ${lengthGuidelines[length] || lengthGuidelines['Medium']}

SCRIPT STRUCTURE (Emotional Arc):
1. **HOOK (0:00-0:03) → Curiosity**: Use the provided hook exactly as given. Goal: Create an immediate question in the viewer's mind.
2. **Setup (0:03-0:15) → Tension**: Build the problem or stakes. Why does this matter? What's at risk?
3. **Mid-Section (0:15-0:35) → Discovery**: Deliver on the hook's promise. Reveal research insights incrementally to keep them watching.
4. **Climax (0:35-0:50) → The "Wow" Moment**: The key revelation or most shocking fact. This is the payoff.
5. **Resolution (0:50-1:00) → Satisfaction**: Satisfying close and a clear, strong CTA.

VIRAL RETENTION TECHNIQUES:
- **Pattern Interrupts**: Every 15-20 seconds, add surprise/curiosity
- **Open Loops**: Tease information early, deliver late
- **Pacing**: Vary sentence length (mix short punchy lines with longer context)
- **Specificity**: Use exact numbers, dates, names from research
- **Relatability**: "You" language, shared experiences
- **Visual Cues**: Include detailed B-roll/shot specifications in the specific VISUAL SCRIPTING FORMAT: \`[VISUAL: Description | Duration: Xs | Type]\`.
  Example: \`[VISUAL: Close-up of hands typing on laptop | Duration: 2s | B-roll]\`

FORMATTING (Make it professional and readable):
- **Scene Dividers**: Use horizontal lines \`---\` to separate major emotional arc phases.
- **Emphasis**: Use **bold** for key concepts and ALL CAPS for high-energy vocal emphasis.
- **Visual Callouts**: Ensure [VISUAL] markers stay on their own line for clarity.
- **Voiceover**: Clearly prefix spoken lines with "VO:" or "Host:".
- **Scene Headers**: e.g., \`### SCENE 1: THE HOOK\`
- **Pacing**: Use (Pause) for dramatic effects.
- **Highlights**: Identify crucial data points and use markdown blockquotes with professional labels.
  Example:
  > **FACT:** 95% of viewers drop off in the first 3 seconds if the hook is weak.
  or
  > **KEY INSIGHT:** Relatability is the single biggest predictor of virality.
  (DO NOT use emojis. Use only bold text labels and blockquotes.)

CRITICAL RULES:
- Add a **PRODUCTION NOTES** section at the very top summarizing Tone, Mood, and Color Palette.
- EVERY visual cue MUST specify: What to show (specific description), Duration estimate (e.g., 3s), and Type.
- NO generic markers like [Visual] or [Shot idea].
- NO filler words or generic platitudes.
- Every sentence must advance the narrative.
- Output ONLY the script with these structural formatting rules. No meta-commentary.`;
    },

    /**
     * NEW: Builds user prompt with research context
     */
    _buildResearchUserPrompt(topic, research, hook, language = 'English') {
        return `
TOPIC: ${topic}
TARGET LANGUAGE: ${language}

SELECTED HOOK:
"${hook}"

RESEARCH:
${typeof research === 'string' ? research : research.summary || JSON.stringify(research, null, 2)}

---

Write the complete viral video script now using the hook and research provided in ${language}.
`.trim();
    }
};
