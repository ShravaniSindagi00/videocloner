import { NextResponse } from 'next/server';
import { perplexity } from '@/lib/perplexity';
import { AIAgent } from '@/lib/ai-agent';

/**
 * POST /api/ai/research
 * Researches a topic using Perplexity API OR extracts insights from a prompt using Gemini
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

    // If a prompt is provided, use Gemini to extract insights
    if (prompt && prompt.trim().length > 0) {
      console.log('Research API: Using Gemini to extract insights from prompt');
      const systemPrompt = `You are an expert content researcher specializing in viral video briefings. Your task is to analyze the provided CONTENT and extract key research insights for high-retention video scripts as a structured JSON object.
            
            CATEGORIZE THE TOPIC:
            - Technical/Business: Focus on Stats, Use Cases, Misconceptions.
            - Creative: Focus on Examples, Techniques, Common Mistakes.
            - Historical: Focus on Timeline, Lasting Impact.
            
            CRITICAL: Generate in ${language}. RETURN ONLY VALID JSON.
            Structure:
            {
              "topicType": "technical" | "creative" | "historical" | "business",
              "summary": {
                "bigIdea": "One-sentence core insight",
                "whyNow": "Summary of importance",
                "targetRelevance": "Why audience should care"
              },
              "keyFacts": [{ "title": "Fact", "description": "Desc", "analogy": "Comparison", "shockScore": 1-10, "visualCue": "How to show on screen", "source": "Source" }],
              "viralAngles": [{ "hookIdea": "Title/Hook", "strategy": "Retention strategy", "shockScore": 8-10, "platform": "Platform" }],
              
              "stats": [], "keyContext": [], "timeline": [],
              "techniques": [], "examples": [], "commonMistakes": [],
              "misconceptions": [], "eli5": "", "realWorldCases": [], "contrastMoments": [], "lastingImpact": "", "platformNotes": { "tiktok": "", "youtube": "", "instagram": "" }
            }`;

      const userPrompt = `TOPIC: ${topic}\n\nCONTENT TO ANALYZE:\n${prompt}`;

      const result = await AIAgent.generate({
        systemPrompt,
        userPrompt,
        temperature: 0.1
      });

      // Clean the result and parse JSON
      let parsedData;
      try {
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? jsonMatch[0] : result;
        parsedData = JSON.parse(jsonStr);
      } catch (e) {
        console.error('Gemini extraction parse error:', e);
        parsedData = { summary: result, howItWorks: "Unable to parse structure" };
      }

      return NextResponse.json({
        success: true,
        data: {
          summary: parsedData,
          citations: [],
          topic: topic.trim(),
          source: 'gemini_extraction'
        }
      });
    }

    // Use Perplexity for real web research
    const result = await perplexity.research(topic.trim(), language);

    return NextResponse.json({
      success: true,
      data: {
        summary: result.summary,
        citations: result.citations || [],
        topic: topic.trim(),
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
