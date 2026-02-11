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
                        1. **Pacing**: Vary sentence length, cut fluff
                        2. **Transitions**: Smooth section changes with curiosity hooks
                        3. **Engagement**: Add pattern interrupts every 15-20 seconds
                        4. **CTA**: Strong, clear call-to-action at the end
                        5. **Language**: Conversational, punchy, active voice
                        
                        Keep the core content but make it MORE engaging.`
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

SCRIPT STRUCTURE:
1. **HOOK (First 3 seconds)**: Use the provided hook exactly as given, or enhance it slightly
2. **Context Setup (5-10 seconds)**: Quick background - why should viewers care?
3. **Main Content (60-70% of video)**: Deliver on the hook's promise using research insights
4. **Climax/Payoff (10-15 seconds)**: The "wow" moment or key revelation
5. **CTA (Last 5 seconds)**: Strong call-to-action

VIRAL RETENTION TECHNIQUES:
- **Pattern Interrupts**: Every 15-20 seconds, add surprise/curiosity
- **Open Loops**: Tease information early, deliver late
- **Pacing**: Vary sentence length (mix short punchy lines with longer context)
- **Specificity**: Use exact numbers, dates, names from research
- **Relatability**: "You" language, shared experiences
- **Visual Cues**: Include [Shot ideas] in brackets for key moments

FORMATTING:
- Write in spoken word (contractions, casual language)
- Mark beats with line breaks
- Use ALL CAPS for emphasis moments
- Include [Visual] suggestions in brackets
- Add (Pause) where dramatic pauses should occur

CRITICAL RULES:
- NO generic platitudes
- NO filler words
- Every sentence must advance the narrative
- Prioritize RETENTION over information density
- Make it sound natural, not scripted

Output ONLY the script. No meta-commentary.`;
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
