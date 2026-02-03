import { NextResponse } from 'next/server';
import { AIAgent } from '@/lib/ai-agent';

/**
 * POST /api/ai/hooks
 * Generates multiple hook options based on research
 */
export async function POST(req) {
    try {
        const { topic, research, language = 'English' } = await req.json();

        if (!topic || !research) {
            return NextResponse.json(
                { error: 'Topic and research are required' },
                { status: 400 }
            );
        }

        const systemPrompt = buildHookGenerationPrompt(language);
        const userPrompt = buildHookUserPrompt(topic, research, language);

        // Generate hooks using AI
        const response = await AIAgent.generate({
            systemPrompt,
            userPrompt,
            temperature: 0.8,
            provider: 'gemini'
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
function buildHookGenerationPrompt(language = 'English') {
    return `You are a viral video hook specialist with expertise in YouTube Shorts, TikTok, and Instagram Reels. Your hooks achieve 80%+ 3-second retention rates.

CRITICAL: You MUST generate the hooks in ${language}.

═══════════════════════════════════════════════════════════════
HOOK PSYCHOLOGY PRINCIPLES
═══════════════════════════════════════════════════════════════

1. **Pattern Interrupt** - Break the scroll with unexpected openings
2. **Curiosity Gap** - Tease information without revealing it
3. **Emotional Trigger** - Fear, surprise, excitement, or controversy
4. **Immediate Value** - Promise a clear payoff in the first 3 seconds
5. **Relatability** - Create a "that's me" moment

═══════════════════════════════════════════════════════════════
HOOK TYPES TO USE
═══════════════════════════════════════════════════════════════

• **Question Hook**: "What if I told you..." / "Have you ever noticed..."
• **Shock Hook**: "Nobody talks about..." / "This is actually illegal..."
• **Story Hook**: "Three days ago, I discovered..." / "I used to think..."
• **Stat Hook**: "97% of people don't know..." / "Studies show..."
• **Challenge Hook**: "This is impossible but..." / "I bet you can't..."
• **POV Hook**: "POV: You just realized..." / "POV: When you find out..."
• **Myth-Buster Hook**: "Everything you know about X is wrong..."
• **Secret Hook**: "The industry doesn't want you to know..."

═══════════════════════════════════════════════════════════════
OUTPUT FORMAT
═══════════════════════════════════════════════════════════════

Generate exactly 5 diverse hooks. Return as a valid JSON array:

[
  {
    "text": "The actual hook text (15-25 words max, conversational, punchy)",
    "type": "Hook Type (from list above)",
    "reasoning": "Why this works (mention specific psychology principle)",
    "retention_score": 85
  }
]

═══════════════════════════════════════════════════════════════
QUALITY RULES
═══════════════════════════════════════════════════════════════

- Keep hooks UNDER 25 words
- Use conversational, natural language
- Avoid clickbait that doesn't deliver
- Each hook should use a DIFFERENT type
- Make hooks specific to the topic (not generic)
- Include a number or specific detail when possible

Return ONLY the JSON array, nothing else.`;
}

/**
 * Builds the user prompt with topic and research context
 */
function buildHookUserPrompt(topic, research, language = 'English') {
    // Extract text content from research (handle HTML or plain text)
    const researchText = typeof research === 'string'
        ? research.replace(/<[^>]*>/g, ' ').substring(0, 2000)
        : JSON.stringify(research).substring(0, 2000);

    return `
TOPIC: ${topic}

RESEARCH CONTEXT:
${researchText}

Generate 5 diverse, high-retention hooks for a video about this topic in ${language}.
Use insights from the research to make hooks specific and compelling.

Return ONLY valid JSON array.
`.trim();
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
                    retention_score: hook.retention_score || 75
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
