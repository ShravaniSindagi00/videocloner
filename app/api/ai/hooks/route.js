import { NextResponse } from 'next/server';
import { AIAgent } from '@/lib/ai-agent';

/**
 * POST /api/ai/hooks
 * Generates multiple hook options based on research
 */
export async function POST(req) {
    try {
        const { 
            topic, 
            research, 
            language = 'English', 
            platform = 'YouTube Shorts',
            audience = 'General viral video viewers',
            tone = 'educational',
            styleNotes = ''
        } = await req.json();

        if (!topic || !research) {
            return NextResponse.json(
                { error: 'Topic and research are required' },
                { status: 400 }
            );
        }

        // Condense research intelligently if it's too large
        const condensedResearch = await summarizeForHooks(research);

        const systemPrompt = buildHookGenerationPrompt(language, platform);
        const userPrompt = buildHookUserPrompt(topic, condensedResearch, language, platform, audience, tone, styleNotes);

        // Generate hooks using AI
        const response = await AIAgent.generate({
            systemPrompt,
            userPrompt,
            temperature: 0.8,
            provider: 'gemini',
            modelName: 'gemini-2.5-flash'
        });

        // Parse the response to extract hooks
        const hooks = parseHooksFromResponse(response);

        return NextResponse.json({
            success: true,
            hooks: hooks
        });

    } catch (error) {
        console.error('Hooks Generation API Error:', error);
        return NextResponse.json(
            {
                error: 'Failed to generate hooks',
                details: error.message
            },
            { status: 500 }
        );
    }
}

/**
 * Builds robust system prompt for hook generation
 */
function buildHookGenerationPrompt(language = 'English', platform = 'YouTube Shorts') {
    let platformGuideline = "";
    let maxWords = 25;

    if (platform === 'TikTok') {
        platformGuideline = "TikTok: 5-12 words MAX. Immediate hook, no setup. Statement or single question. 'This changed everything.'";
        maxWords = 12;
    } else if (platform === 'YouTube Shorts') {
        platformGuideline = "YouTube Shorts: 10-20 words. Can build tension. 'What if I told you...', 'This is why...', question-answer tease.";
        maxWords = 20;
    } else if (platform === 'Instagram Reels') {
        platformGuideline = "Instagram Reels: 12-18 words. Visual-forward. POV, scenario, visual reveal. 'POV: You just discovered...'";
        maxWords = 18;
    }

    return `You are a viral video hook specialist. Your hooks achieve 80%+ 3-second retention rates by stopping the scroll immediately.

CRITICAL: You MUST generate the hooks in ${language}.
PLATFORM: ${platform}

═══════════════════════════════════════════════════════════════
HOOK PSYCHOLOGY FRAMEWORK
═══════════════════════════════════════════════════════════════
1. Pattern Interrupt: Break expectations/scroll behavior immediately.
2. Curiosity Gap: Tease information without revealing it too soon.
3. Emotional Trigger: Tap into fear, surprise, FOMO, or controversy.
4. Immediate Value: Promise a clear payoff in the first 3 seconds.
5. Relatability: Create a "that's me!" moment.

═══════════════════════════════════════════════════════════════
PLATFORM CONSTRAINTS (${platform})
═══════════════════════════════════════════════════════════════
${platformGuideline}
Adhere strictly to the word count and stylistic pacing for ${platform}.

═══════════════════════════════════════════════════════════════
HOOK TYPES TO USE
═══════════════════════════════════════════════════════════════
• Stat Shock: "97% of people don't know..."
• Myth Buster: "Everything you know about X is wrong"
• Secret Reveal: "The industry hides this..."
• Challenge: "This seems impossible, but..."
• Story Tease: "Three days ago, I discovered..."
• POV: "POV: When you realize..."
• Question: "What if I told you..."
• Contrast: "You think it's X, but it's actually Y"

═══════════════════════════════════════════════════════════════
OUTPUT FORMAT (JSON)
═══════════════════════════════════════════════════════════════
Generate exactly 5 diverse hooks. Return as a valid JSON array:

[
  {
    "text": "The hook text (max ${maxWords} words)",
    "type": "Hook type from list above",
    "reasoning": "Why this works (reference specific psychology + research insight)",
    "platform": "${platform}",
    "confidence": {
      "specificityScore": 1-10,
      "psychologyScore": 1-10,
      "platformFitScore": 1-10,
      "voiceMatchScore": 1-10
    },
    "visualSuggestion": "Opening shot idea to pair with this hook"
  }
]

═══════════════════════════════════════════════════════════════
QUALITY REQUIREMENTS
═══════════════════════════════════════════════════════════════
✓ Each hook uses a DIFFERENT type
✓ Each hook references SPECIFIC details from research (number, name, fact)
✓ Length adheres strictly to platform constraints (MAX ${maxWords} words)
✓ No generic templates ("In this video" ❌)
✓ No clickbait that doesn't deliver
✓ Matches creator voice profile

Return ONLY the JSON array, nothing else.`;
}

/**
 * Builds the user prompt with topic and research context
 */
function buildHookUserPrompt(topic, researchText, language = 'English', platform = 'YouTube Shorts', audience = '', tone = 'educational', styleNotes = '') {
    return `
TOPIC: ${topic}
PLATFORM: ${platform}
AUDIENCE: ${audience}

CREATOR VOICE MATCHING:
- Tone: ${tone}
- Style Notes: ${styleNotes}

RESEARCH KEY INSIGHTS (Ammunition):
${researchText}

Generate 5 diverse, high-retention hooks for a video about this topic in ${language} specifically optimized for ${platform}.
Ensure each hook uses 'ammunition' from the research insights above.

Return ONLY valid JSON array.
`.trim();
}

/**
 * Intelligently condenses research to preserve high-value ammunition for hooks
 */
async function summarizeForHooks(research, maxChars = 2000) {
    // Extract text content from research (handle HTML or plain text)
    let rawText = typeof research === 'string'
        ? research.replace(/<[^>]*>/g, ' ')
        : JSON.stringify(research);

    // If research is small enough, return as is (but cleaned)
    if (rawText.length <= maxChars) {
        return rawText.trim();
    }

    try {
        console.log(`Summarizing research (original length: ${rawText.length})...`);
        
        const systemPrompt = `You are a research analyst for a viral content creator. 
Your goal is to condense long research data into a "Hook Ammunition" sheet.
Focus EXCLUSIVELY on:
1. Surprising statistics or data points
2. Common misconceptions being debunked
3. "Shock" factors or counter-intuitive findings
4. Specific, vivid examples or stories

Keep the output under 1500 characters. Use bullet points. 
Do not include fluff, introductions, or conclusions. Just the raw 'ammunition'.`;

        const userPrompt = `CONDENSE THIS RESEARCH INTO HOOK AMMUNITION:
${rawText}`;

        const condensed = await AIAgent.generate({
            systemPrompt,
            userPrompt,
            temperature: 0.3, // Low temperature for factual extraction
            provider: 'gemini'
        });

        return condensed;
    } catch (error) {
        console.error('Error in summarizeForHooks:', error);
        // Fallback to truncation if AI summarization fails
        return rawText.substring(0, maxChars);
    }
}

/**
 * Parses hooks from AI response
 */
function parseHooksFromResponse(response) {
    try {
        // Try to extract JSON array from response
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            const hooks = JSON.parse(jsonMatch[0]);
            if (Array.isArray(hooks) && hooks.length > 0) {
                return hooks.map((hook, index) => ({
                    id: `hook_${index + 1}`,
                    text: hook.text || '',
                    type: hook.type || 'General',
                    reasoning: hook.reasoning || '',
                    platform: hook.platform || '',
                    confidence: hook.confidence || {
                        specificityScore: 7,
                        psychologyScore: 7,
                        platformFitScore: 7,
                        voiceMatchScore: 7
                    },
                    visualSuggestion: hook.visualSuggestion || '',
                    retention_score: hook.retention_score || 85 // Maintain for backward compatibility
                }));
            }
        }

        // Fallback: if JSON parsing fails, return a default hook
        console.warn('Failed to parse hooks JSON, using fallback');
        return [{
            id: 'hook_1',
            text: 'Let me show you something that changed my perspective...',
            type: 'Story Hook',
            reasoning: 'Fallback hook due to parsing error',
            retention_score: 70
        }];

    } catch (error) {
        console.error('Hook parsing error:', error);
        return [{
            id: 'hook_1',
            text: 'This is something you need to know...',
            type: 'General',
            reasoning: 'Error fallback',
            retention_score: 65
        }];
    }
}
