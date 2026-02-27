import { NextResponse } from 'next/server';
import { perplexity } from '@/lib/perplexity';

/**
 * POST /api/ai/research
 * Always uses Perplexity sonar-pro for web-grounded research.
 *
 * The "Script Source" field (prompt) is treated as optional CONTEXT, not a branch switch:
 *  - Empty prompt       → plain topic search via Perplexity
 *  - Short prompt ≤ 500 chars (search instruction, question, key phrases)
 *                       → appended directly to the search query so Perplexity uses it as intent
 *  - Long prompt > 500 chars (pasted transcript, article, remix content)
 *                       → only a 200-char teaser is appended as a hint;
 *                         we don't want Perplexity to analyze a transcript instead of searching the web
 *
 * This approach eliminates the previous Gemini extraction branch, which had no web access
 * and hallucinated facts when given a search instruction instead of actual content.
 */
export async function POST(req) {
  try {
    const { topic, prompt, language = 'English' } = await req.json();

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return NextResponse.json(
        { error: 'Topic is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    const cleanTopic = topic.trim();
    const cleanPrompt = prompt?.trim() ?? '';

    // Build the search query that Perplexity will receive as the user message
    let searchQuery = cleanTopic;

    if (cleanPrompt.length > 0) {
      if (cleanPrompt.length <= 500) {
        // Short context: a search instruction, question, or key phrases.
        // Append in full so Perplexity uses it as research intent.
        console.log('[Research API] Short context provided — appending to Perplexity query.');
        searchQuery = `${cleanTopic}\n\nResearch Context / Instructions from user:\n${cleanPrompt}`;
      } else {
        // Long context: likely a pasted transcript or remix content.
        // Only attach the first 200 chars as a topical hint — don't confuse Perplexity
        // by asking it to "search" the content of an entire article.
        const hint = cleanPrompt.substring(0, 200).replace(/\n/g, ' ').trim();
        console.log(`[Research API] Long context (${cleanPrompt.length} chars) — using 200-char hint with Perplexity query.`);
        searchQuery = `${cleanTopic}\n\nTopical hint from user context: "${hint}..."`;
      }
    } else {
      console.log('[Research API] No additional context — plain Perplexity search.');
    }

    // Always use Perplexity sonar-pro for web-grounded, citation-backed research
    const result = await perplexity.research(searchQuery, language);

    return NextResponse.json({
      success: true,
      data: {
        summary: result.summary,
        citations: result.citations || [],
        topic: cleanTopic,
        source: 'perplexity_research'
      }
    });

  } catch (error) {
    console.error('Research API Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to research topic',
        details: error.message
      },
      { status: 500 }
    );
  }
}
