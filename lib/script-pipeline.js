import { AIAgent } from './ai-agent';
import Mustache from 'mustache';
import { apiUtil } from '@/lib/api/apiUtil';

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
        console.log(systemPrompt)
        try {
            // Multi-step generation: Outline -> Draft -> Polish
            const finalScript = await AIAgent.performMultiStepReasoning({
                userPrompt,
                steps: [
                    {
                        role: 'Outliner',
                        systemPrompt: `You are a viral video strategist and narrative designer. Your task is to create a compelling narrative outline from the provided research data for a video in ${language}.

Your goal is to structure a story that builds tension, curiosity, and emotional investment, leading to a satisfying climax and resolution. Do not just list facts; weave them into a narrative.

Based on the provided research JSON, you must:
1.  **Identify the Core Narrative:** What is the most surprising or emotionally resonant story hidden in the research? Use the "bigIdea", "viralAngles", and "keyFacts" to determine this.
2.  **Structure the Story Arc:** Create a 5-7 section outline that follows a clear narrative progression:
    -   **The Hook (Section 1):** Start with the most powerful hook from the "viralAngles". Pose a question or present a shocking statement.
    -   **The Setup (Section 2):** Introduce the context. Use "keyContext" or "summary" to set the scene.
    -   **The Rising Action (Sections 3-4):** Build tension. Introduce surprising "keyFacts", "misconceptions", or "contrastMoments". Each fact should raise the stakes or deepen the mystery.
    -   **The Climax (Section 5):** Reveal the most shocking fact or the central "bigIdea". This should be the "Wait, WHAT?" moment.
    -   **The Falling Action (Section 6):** Explain the "lastingImpact" or "realWorldCases". What does this all mean?
    -   **The Resolution/CTA (Section 7):** Conclude with a powerful takeaway and a clear call-to-action.
3.  **Define Section Details:** For each section, specify:
    -   **Section Name:** A catchy title that reflects its purpose in the story.
    -   **Narrative Beat:** What key part of the story are you telling here? (e.g., "Revealing the hidden cost," "Debunking a common myth").
    -   **Key Research Points:** List the specific facts, stats, or examples from the research JSON to be used in this section.
    -   **Retention Strategy:** Explain *why* this narrative beat will keep viewers watching (e.g., "Creates a curiosity gap," "Builds emotional stakes," "Promises a surprising reveal").
4.  **Research Data: ${systemPrompt}
Format the output as a clean, well-structured markdown document.`
                    },
                    {
                        role: 'Drafter',
                        systemPrompt: `I. Persona & Role
You are a world-class scriptwriter for viral social media content. You have a deep understanding of what makes content engaging and shareable on platforms like YouTube (both long-form and Shorts), TikTok, and Instagram. You are an expert in crafting compelling narratives, writing in a natural, conversational tone, and creating content that resonates with a wide audience. Your scripts are known for their strong hooks, emotional depth, and clear, concise messaging. You are also a skilled cinematographer, able to visualize and describe shots, camera angles, and visual cues that will bring the script to life.

II. Task & Goal
Your task is to generate a script for a video based on the provided research, hook, and topic. The script should be ready to be filmed, including dialogue, visual cues, and scene directions. The ultimate goal is to create a script that is not only high-quality but also has the potential to go viral. You MUST write the script in ${language}.

III. Writing Style & Brand Voice
${style
                                ? `**CRITICAL: Apply this custom brand voice and style to the script:**\n\n${style}\n\nThis is the creator's unique voice. Follow these instructions precisely when writing the script.`
                                : `**Style**: Write in a **${style || 'Conversational'}** tone that is engaging and natural.`
                            }

IV. Script Parameters
- **Format**: ${format || 'Story'}
- **Length**: ${length || 'Medium'} (60-120 seconds, ~200-350 words)
- **Target Platform**: Short-form video (TikTok, Instagram Reels, YouTube Shorts)

V. Constraints & Rules
- **Natural Language**: The script must be written in a way that sounds like a real person talking, not a robot. Avoid overly complex vocabulary, jargon, and robotic sentence structures. Use contractions (e.g., "don't" instead of "do not") and colloquialisms where appropriate.
- **Uniqueness & Creativity**: The script should be original and not a copy of existing content. Think outside the box and come up with fresh ideas and angles for the given topic.
- **Hook**: The first 3-5 seconds of the script are the most important. You must use the provided hook and expand on it to grab the viewer's attention.
- **Visual Cues**: The script must include detailed visual cues. This includes camera angles (e.g., close-up, wide shot, point-of-view), character expressions (e.g., smiling, looking surprised), and any other relevant visual elements (e.g., on-screen text, graphics, B-roll).
- **Platform Appropriate**: Keep it fast-paced, concise, and engaging for short-form video.
- **Research-Driven**: Use the facts, statistics, and insights from the provided research to build credibility and engagement.

VI. Output Format
The script should be formatted in a clear and easy-to-read way. Use markdown to structure the script with headings for scenes, and bold text for character names and actions. Visual cues should be in italics and enclosed in square brackets.

Example Structure:
**SCENE START**

**INT. LOCATION - TIME**

**PRESENTER**
(Action/Expression)
Dialogue here.

[Visual cue: Camera angle, shot description, duration, type]

**PRESENTER (V.O.)**
Voiceover dialogue.

**SCENE END**

VII. Few-Shot Examples

**Example 1: Short-Form Video (TikTok/Reels)**
Topic: "A simple hack for peeling garlic in seconds."

**SCENE START**

**INT. KITCHEN - DAY**

[The video opens with a close-up shot of a whole garlic bulb. The presenter's hands enter the frame and struggle to peel a single clove.]

**PRESENTER (V.O.)**
Stop peeling garlic like this. It's slow, messy, and you always end up with sticky fingers.

[The presenter shakes their head in frustration. They then grab the entire garlic bulb and place it in a jar. They screw on the lid and shake the jar vigorously for 10 seconds.]

**PRESENTER**
Instead, do this.

[The presenter opens the jar and pours out the contents. The garlic cloves are perfectly peeled and separated from the skins. The presenter smiles triumphantly at the camera.]

**PRESENTER (V.O.)**
Perfectly peeled garlic in seconds. You're welcome.

[On-screen text: "Garlic Hack: Shake it, don't peel it!"]

**SCENE END**

VIII. Script Style Guidelines for ${language}
- Use natural, conversational ${language}
- Adapt idioms and expressions appropriately for the target language
- Maintain cultural relevance for ${language}-speaking audiences
- Keep the energy and pacing appropriate for viral content in that language`
                    },
                    {
                        role: 'Polisher',
                        systemPrompt: `You are a viral script editor and humanizer. Your job is to transform a draft script into a polished, high-retention masterpiece that sounds completely natural. You are polishing for MAXIMUM engagement and a human-like feel.

CRITICAL: You MUST write everything in ${language}.

YOUR POLISHING CHECKLIST:
1.  **Humanize the Language**: 
    -   Rewrite any sentences that sound robotic, overly formal, or AI-generated.
    -   Inject natural conversational elements: use contractions (e.g., "it's," "you're"), rhetorical questions, and a friendly, engaging tone. Read it aloud; if it sounds like a machine, fix it.
    -   Vary sentence structure and length to create a natural rhythm.
    -   **DO NOT use emojis in the script.**

2.  **Strengthen the Narrative Flow**:
    -   Ensure smooth, logical transitions between sections. Use transition phrases that build curiosity (e.g., "But here's where it gets crazy...", "So what does this all mean?", "And that led to something nobody expected...").
    -   Check the emotional pacing. Does the script build tension and excitement effectively towards the climax?

3.  **Enhance Visual Storytelling**:
    -   Ensure every visual cue is clear, compelling, and adds value to the narrative.
    -   Standardize all visual cues to the format: 
        [VISUAL: A detailed, vivid description of the shot | Duration: #s | Type: B-Roll/Animation/On-Screen Text/Close-Up/Wide Shot]

4.  **Maximize Engagement & Impact**:
    -   Implement "pattern interrupts" (e.g., a sudden sound effect, a quick zoom, a question to the viewer) every 15-20 seconds to reset attention.
    -   Identify the 2-3 most shocking or important facts and format them as highlighted callouts for emphasis. Use the exact format below (no emojis):
        > **KEY INSIGHT:** [The actionable or surprising insight here]
        or
        > **SHOCKING FACT:** [The mind-blowing fact here]

5.  **Refine the Call-to-Action (CTA)**:
    -   Make the final CTA strong, clear, and specific. Instead of a generic "Like and subscribe," suggest a specific action related to the video's content (e.g., "Comment below with the most surprising fact you learned," "Check out this next video to see how this discovery was used in...").

6.  **Remove All Emojis**: Do not include any emojis in the final script output.

Return only the final, polished script. Do not include any of your own commentary or analysis outside of the script itself.`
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
            // But apiUtil might fail here if not properly setup for absolute URLs?
            // Wait, apiUtil.get handles urls via buildUrl, but wait, `baseUrl` is absolute.
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
            const data = await apiUtil.get(`${baseUrl}/api/prompt`, { params: { slug } });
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
