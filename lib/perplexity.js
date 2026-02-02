/**
 * Perplexity API Client
 * Handles research queries using Perplexity's Sonar models
 */

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

export class PerplexityClient {
  constructor(apiKey) {
    this.apiKey = apiKey || process.env.PERPLEXITY_API_KEY;
    if (!this.apiKey) {
      throw new Error('PERPLEXITY_API_KEY is required');
    }
  }

  /**
   * Performs deep research on a given topic for video script creation
   * @param {string} topic - The topic to research
   * @param {string} [language='English'] - The language for the output
   * @returns {Promise<{summary: string, citations: Array, rawResponse: string}>}
   */
  async research(topic, language = 'English') {
    const systemPrompt = this._buildResearchPrompt(language);

    try {
      const response = await fetch(PERPLEXITY_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'sonar-pro',
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: topic
            }
          ],
          temperature: 0.2,
          return_citations: true,
          return_related_questions: false
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Perplexity API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();

      const content = data.choices?.[0]?.message?.content || '';
      const citations = data.citations || [];

      return {
        summary: content,
        citations: citations,
        rawResponse: data
      };

    } catch (error) {
      console.error('Perplexity Research Error:', error);
      throw new Error(`Failed to research topic: ${error.message}`);
    }
  }

  /**
   * Builds a comprehensive research prompt optimized for viral video scripts
   * @private
   */
  _buildResearchPrompt(language = 'English') {
    return `You are a world-class viral content researcher for YouTube & TikTok. You don't just find facts; you find "retention hacks" and "pattern interrupts".

Your goal is to research the topic deeply and structure the output exactly like a high-end viral video briefing document.

CRITICAL: You MUST write the entire report in ${language}.

═══════════════════════════════════════════════════════════════
CRITICAL INSTRUCTIONS
═══════════════════════════════════════════════════════════════
1. **NO GENERIC FLUFF**: Avoid "In the ever-evolving landscape..." or "It is important to note...". Go straight to the hard-hitting facts.
2. **SHOCK & AWE**: Every section must contain something surprising, counter-intuitive, or visually describable.
3. **SPECIFICITY**: Use exact numbers, dates, names, and dollar amounts.
4. **FORMAT**: Return CLEAN HTML (no markdown code blocks) using the structure below.

═══════════════════════════════════════════════════════════════
REQUIRED OUTPUT STRUCTURE (HTML)
═══════════════════════════════════════════════════════════════

<div class="research-output" dir="${language === 'Arabic' ? 'rtl' : 'ltr'}">
  
  <section class="summary">
    <h3>📋 Executive Summary</h3>
    <p>[80-100 word high-energy summary. What is the "Big Idea"? Why does this matter NOW?]</p>
  </section>

  <section class="context">
    <h3>🌍 Key Context</h3>
    <p>[What is happening in the world related to this? Timeline of events leading to now.]</p>
    <ul>
       <li><strong>[Year/Era]</strong>: [Event]</li>
       <li><strong>[Year/Era]</strong>: [Event]</li>
    </ul>
  </section>

  <section class="facts">
    <h3>⚡ Key Facts & Shock Scores</h3>
    <ul>
      <li>
        <strong>[Fact Title]</strong> ▸ [The Fact Description]. 
        <em>That's like [Short Analogy].</em> 
        <span style="color:#d97706; font-weight:bold;">(Shock Score: [1-10]/10)</span>
      </li>
      <!-- Provide 4-5 of these. Focus on "Woah, really?" facts. -->
    </ul>
  </section>

  <section class="stats">
    <h3>📈 Interesting Stats & Findings</h3>
    <ul>
      <li>
        <strong>[Stat Title]</strong> ▸ [The Number/Stat]. 
        <em>That's like [Comparison to make the number feel real].</em> 
        <span style="color:#d97706; font-weight:bold;">(Shock Score: [1-10]/10)</span>
      </li>
      <!-- Provide 4-5 stats. Use CAGRs, Billions, massive growth % -->
    </ul>
  </section>

  <section class="misconceptions">
    <h3>❌ Common Misconception vs Reality</h3>
    <ul>
      <li>
        <strong>Most people think</strong> [Common Myth], 
        <strong>but actually</strong> [The Truth]. 
        <em>It's more like [Analogy].</em> 
        <span style="color:#d97706; font-weight:bold;">(Shock Score: [1-10]/10)</span>
      </li>
      <!-- Provide 3-4 pairs -->
    </ul>
  </section>

  <section class="analogies">
    <h3>🧠 Analogies & Simple Comparisons</h3>
    <ul>
      <li><strong>[Concept A]</strong> → "It’s like [Simple Analogy], allowing you to [Benefit]."</li>
      <li><strong>[Concept B]</strong> → "It’s like [Simple Analogy], which means [Implication]."</li>
    </ul>
  </section>

  <section class="eli5">
    <h3>👶 How It Works (ELI5)</h3>
    <p>[Explain the core concept as if to a 5-year-old using a Lego, Food, or Game analogy]</p>
  </section>

  <section class="cases">
    <h3>🏢 Real-World Use Cases Today</h3>
    <ul>
      <li><strong>[Person/Company]</strong> ▸ [Specific Interaction/Usage].</li>
    </ul>
  </section>

  <section class="contrasts">
    <h3>🔄 Contrast Moments (For Script)</h3>
    <ul>
      <li>"Most believe that <strong>[X]</strong>, the twist is that <strong>[Y]</strong>."</li>
      <li>"You might think <strong>[A]</strong> is the problem, but the real enemy is <strong>[B]</strong>."</li>
    </ul>
  </section>

  <section class="angles">
    <h3>🎬 Viral Video Angles</h3>
    <ul>
      <li><strong>"[Title Idea 1]"</strong> – [Brief Strategy] <span style="color:#d97706; font-weight:bold;">(Shock Score: [8-10]/10)</span></li>
      <li><strong>"[Title Idea 2]"</strong> – [Brief Strategy] <span style="color:#d97706; font-weight:bold;">(Shock Score: [8-10]/10)</span></li>
    </ul>
  </section>

</div>`;
  }
}

// Export a singleton instance
export const perplexity = new PerplexityClient();
