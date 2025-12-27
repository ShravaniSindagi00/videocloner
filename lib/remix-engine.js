// Unified Remix Engine - Powers all content transformation

import { improveContent, generateHashtags } from './content-improver';
import { generatePlatformAdaptation, generateToneVariations } from './content-studio';
import { fillTemplateVariables } from './template-library';

export async function remixContent(content, remixOptions) {
    const {
        mode = 'platform', // 'platform' | 'tone' | 'template' | 'length' | 'style'
        fromPlatform,
        toPlatform,
        fromTone,
        toTone,
        template,
        targetLength, // 'shorter' | 'longer' | 'thread'
        userStyle,
        customInstructions
    } = remixOptions;

    try {
        switch (mode) {
            case 'platform':
                return await remixForPlatform(content, fromPlatform, toPlatform);

            case 'tone':
                return await remixForTone(content, toTone);

            case 'template':
                return await remixWithTemplate(content, template);

            case 'length':
                return await remixForLength(content, targetLength);

            case 'style':
                return await remixWithStyle(content, userStyle);

            case 'custom':
                return await customRemix(content, customInstructions);

            default:
                return { success: false, error: 'Invalid remix mode' };
        }
    } catch (error) {
        console.error('Remix error:', error);
        return { success: false, error: error.message };
    }
}

async function remixForPlatform(content, fromPlatform, toPlatform) {
    const result = await generatePlatformAdaptation(content, fromPlatform, toPlatform);

    if (result.success) {
        // Also generate hashtags for new platform
        const hashtagResult = await generateHashtags(result.adaptation.content, toPlatform, 5);

        return {
            success: true,
            remixed: {
                ...result.adaptation,
                hashtags: hashtagResult.success ? hashtagResult.hashtags : [],
                remixType: 'platform',
                from: fromPlatform,
                to: toPlatform
            }
        };
    }

    return result;
}

async function remixForTone(content, targetTone) {
    const result = await generateToneVariations(content, [targetTone]);

    if (result.success && result.variations.length > 0) {
        return {
            success: true,
            remixed: {
                content: result.variations[0].content,
                tone: targetTone,
                remixType: 'tone'
            }
        };
    }

    return { success: false, error: 'Tone remix failed' };
}

async function remixWithTemplate(content, template) {
    const prompt = `Adapt this content to fit this template structure:

Original content:
"${content}"

Template:
"${template.template}"

Instructions:
- Extract key ideas from the original content
- Fill in the template with those ideas
- Maintain the template's structure and style
- Make it feel natural, not forced

Return only the filled template, no explanations.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                remixed: {
                    content: data.data.trim(),
                    templateUsed: template.title,
                    remixType: 'template'
                }
            };
        }

        return { success: false, error: 'Template remix failed' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function remixForLength(content, targetLength) {
    let action = '';

    switch (targetLength) {
        case 'shorter':
            action = 'shorten';
            break;
        case 'longer':
            action = 'expand';
            break;
        case 'thread':
            action = 'thread';
            break;
        default:
            return { success: false, error: 'Invalid target length' };
    }

    if (action === 'thread') {
        const prompt = `Convert this content into a Twitter/X thread (3-5 tweets):

"${content}"

Requirements:
- First tweet should be a strong hook
- Each tweet should standalone but flow together
- Keep each tweet under 280 characters
- Number the tweets (1/5, 2/5, etc.)

Return as JSON array:
["Tweet 1...", "Tweet 2...", "Tweet 3..."]

Return ONLY valid JSON.`;

        try {
            const response = await fetch('/api/gemini/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            });

            const data = await response.json();

            if (data.success) {
                const jsonMatch = data.data.match(/\[[\s\S]*\]/);
                if (jsonMatch) {
                    const tweets = JSON.parse(jsonMatch[0]);
                    return {
                        success: true,
                        remixed: {
                            content: tweets.join('\n\n'),
                            tweets,
                            remixType: 'length',
                            targetLength: 'thread'
                        }
                    };
                }
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    const result = await improveContent(content, action);

    if (result.success) {
        return {
            success: true,
            remixed: {
                content: result.content,
                remixType: 'length',
                targetLength
            }
        };
    }

    return result;
}

async function remixWithStyle(content, userStyle) {
    const prompt = `Rewrite this content in the following brand style:

Content:
"${content}"

Brand Style Guide:
${userStyle}

Maintain the core message but adjust the voice, tone, and style to match the brand guidelines.

Return only the rewritten content, no explanations.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                remixed: {
                    content: data.data.trim(),
                    remixType: 'style'
                }
            };
        }

        return { success: false, error: 'Style remix failed' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function customRemix(content, instructions) {
    const prompt = `Transform this content according to these instructions:

Content:
"${content}"

Instructions:
${instructions}

Return only the transformed content, no explanations.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                remixed: {
                    content: data.data.trim(),
                    remixType: 'custom'
                }
            };
        }

        return { success: false, error: 'Custom remix failed' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Quick remix presets
export const REMIX_PRESETS = {
    youtubeToTikTok: {
        mode: 'platform',
        fromPlatform: 'youtube',
        toPlatform: 'tiktok'
    },
    youtubeToInstagram: {
        mode: 'platform',
        fromPlatform: 'youtube',
        toPlatform: 'instagram'
    },
    casualToProfessional: {
        mode: 'tone',
        toTone: 'professional'
    },
    longToThread: {
        mode: 'length',
        targetLength: 'thread'
    },
    makeItShorter: {
        mode: 'length',
        targetLength: 'shorter'
    }
};
