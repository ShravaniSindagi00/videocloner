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
      const systemPrompt = `You are a world-class viral content researcher. Your task is to analyze the provided CONTENT (transcript and instructions) and extract key research insights.
            
            CRITICAL: You must generate the research findings in ${language}.
            
            STRUCTURE YOUR OUTPUT AS CLEAN HTML (NO MARKDOWN CODE BLOCKS).
            Use this exact structure:
            
            <div class="research-output" dir="${language === 'Arabic' ? 'rtl' : 'ltr'}">
              <section class="summary">
                <h3>📋 Executive Summary</h3>
                <p>[Extract a high-energy summary of the main idea]</p>
              </section>
            
              <section class="context">
                <h3>🌍 Key Context</h3>
                <p>[Extract relevant background info from the content]</p>
              </section>
            
              <section class="facts">
                <h3>⚡ Key Facts & Shock Scores</h3>
                <ul>
                  <li><strong>[Fact Title]</strong> ▸ [Description]. <span style="color:#d97706; font-weight:bold;">(Shock Score: [1-10]/10)</span></li>
                  <!-- 3-5 facts -->
                </ul>
              </section>
            
              <section class="stats">
                <h3>📈 Interesting Stats & Findings</h3>
                <ul>
                  <li><strong>[Stat Title]</strong> ▸ [Number]. <span style="color:#d97706; font-weight:bold;">(Shock Score: [1-10]/10)</span></li>
                  <!-- 2-3 stats if available, else omit this section -->
                </ul>
              </section>
            
              <section class="misconceptions">
                <h3>❌ Common Misconception vs Reality</h3>
                <ul>
                  <li><strong>Most people think</strong> [Myth], <strong>but actually</strong> [Truth].</li>
                </ul>
              </section>
            
              <section class="eli5">
                <h3>👶 How It Works (ELI5)</h3>
                <p>[Explain the core concept simply based on the content]</p>
              </section>
            </div>
            
            Output ONLY the HTML. No extra text.`;

      const userPrompt = `TOPIC: ${topic}\n\nCONTENT TO ANALYZE:\n${prompt}`;

      const result = await AIAgent.generate({
        systemPrompt,
        userPrompt,
        temperature: 0.3
      });

      // Clean the result of markdown code blocks
      const cleanResult = result.replace(/```html\n?([\s\S]*?)\n?```/g, '$1').replace(/```\n?([\s\S]*?)\n?```/g, '$1').trim();

      return NextResponse.json({
        success: true,
        data: {
          summary: cleanResult,
          citations: [],
          topic: topic.trim(),
          source: 'gemini_extraction'
        }
      });
    }

    // Use Perplexity for real web research
    const result = await perplexity.research(topic.trim(), language);

    // Clean the summary of markdown code blocks
    const cleanSummary = result.summary.replace(/```html\n?([\s\S]*?)\n?```/g, '$1').replace(/```\n?([\s\S]*?)\n?```/g, '$1').trim();

    return NextResponse.json({
      success: true,
      data: {
        summary: cleanSummary,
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
