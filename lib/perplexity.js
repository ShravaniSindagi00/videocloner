/**
 * Perplexity API Client
 * Handles research queries using Perplexity's Sonar models
 */

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

const TRUSTED_DOMAINS = [
  'reuters.com', 'apnews.com', 'bloomberg.com', 'nytimes.com', 'wsj.com', 'theguardian.com',
  'scientificamerican.com', 'nature.com', 'nasa.gov', 'nih.gov', 'who.int',
  'mckinsey.com', 'deloitte.com', 'gartner.com', 'statista.com', 'pewresearch.org',
  'github.com', 'stackoverflow.com', 'medium.com' // Medium is borderline but often has specific tech cases
];

export class PerplexityClient {
  constructor(apiKey) {
    this.apiKey = apiKey || process.env.PERPLEXITY_API_KEY;
  }

  /**
   * Performs deep research on a given topic for video script creation
   * @param {string} topic - The topic to research
   * @param {string} [language='English'] - The language for the output
   * @returns {Promise<{summary: Object, citations: Array, rawResponse: string}>}
   */
  async research(topic, language = 'English') {
    if (!this.apiKey) {
      throw new Error('PERPLEXITY_API_KEY is required for research');
    }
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
          temperature: 0.1, // Lower temperature for more consistent JSON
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
      const rawCitations = data.citations || [];

      // Post-process citations: Filter for recency or authority
      const citations = this._filterCitations(rawCitations);

      // Attempt to parse JSON from the response
      let parsedData;
      try {
        // Find JSON block if it's wrapped in markdown
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? jsonMatch[0] : content;
        parsedData = JSON.parse(jsonStr);
      } catch (parseError) {
        console.error('Failed to parse research JSON:', parseError);
        console.log('Raw content:', content);
        // Fallback for unexpected format
        parsedData = {
          summary: content,
          keyContext: [],
          keyFacts: [],
          misconceptions: [],
          realWorldCases: [],
          viralAngles: [],
          howItWorks: "Unable to parse detailed research structure."
        };
      }

      return {
        summary: parsedData,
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
    return `You are an expert content researcher specializing in viral video briefings. Your research directly informs scripts that achieve 70%+ retention rates.

Your goal is to research the topic deeply and structure the output as a precise JSON object.

CATEGORIZE THE TOPIC FIRST:
- Technical/Business: Focus on Stats, Use Cases, Misconceptions, How It Works.
- Creative: Focus on Examples, Techniques, Common Mistakes.
- Historical: Focus on Timeline (Context), Lasting Impact.

CRITICAL: Write everything in ${language}.
CRITICAL JSON RULE: Every single JSON key MUST remain in English (e.g., "myth", "what", "truth", "explanation", "who"). Only the string values should be translated into ${language}. Do NOT translate the structure itself.

═══════════════════════════════════════════════════════════════
YOUR MISSION
═══════════════════════════════════════════════════════════════
Find surprising, specific, and visually describable information that makes viewers say "Wait, WHAT?" Avoid generic statements. Every fact must be verifiable and impactful.

═══════════════════════════════════════════════════════════════
RESEARCH QUALITY STANDARDS
═══════════════════════════════════════════════════════════════
1. **Specificity**: Use exact numbers, dates, names, dollar amounts.
2. **Recency**: Prioritize sources from the last 12 months.
3. **Authority**: Favor academic, industry, government sources.
4. **Shock Value**: Rate each insight 1-10 for "Woah, really?" factor.
5. **Visual Potential**: Can this be shown compellingly on screen?
6. **Contradictions**: If sources disagree, flag the ambiguity in the description.

═══════════════════════════════════════════════════════════════
CRITICAL INSTRUCTIONS
═══════════════════════════════════════════════════════════════
1. **NO GENERIC FLUFF**: Go straight to hard-hitting facts/insights.
2. **CONTEXT AWARE**: Focus on the relevant sections for the topic type.
3. **MANDATORY CONTENT**: You MUST provide at least 3 "keyFacts" and 3 "viralAngles" for EVERY topic.
4. **FORMAT**: Return ONLY a valid JSON object. No markdown code blocks.

═══════════════════════════════════════════════════════════════
REQUIRED JSON STRUCTURE
═══════════════════════════════════════════════════════════════
{
  "topicType": "technical" | "creative" | "historical" | "business",
  "summary": {
    "bigIdea": "One-sentence core insight",
    "whyNow": "80-100 word high-energy summary. Why this matters today?",
    "targetRelevance": "Why the audience should care about this specific topic."
  },
  "keyFacts": [
    { 
      "title": "Fact Title", 
      "description": "The complete fact with specifics", 
      "analogy": "Relatable comparison",
      "shockScore": 1-10,
      "visualCue": "How to show this on screen compellingly",
      "source": "Specific source name/type"
    }
  ],
  "viralAngles": [
    { 
      "hookIdea": "Compelling title/hook concept", 
      "strategy": "Why this angle works for retention", 
      "shockScore": 8-10,
      "platform": "TikTok" | "YouTube" | "Instagram"
    }
  ],
  
  // OPTIONAL SECTIONS (Fill if they add value)
  "stats": [{ "title": "Stat Title", "value": "Number", "comparison": "Relatable comparison", "shockScore": 1-10, "source": "Source" }],
  "keyContext": [{ "year": "Year/Era", "event": "Event description", "significance": "Why it mattered" }],
  "timeline": [{ "period": "Time", "development": "What happened", "impact": "Short-term impact" }],
  "techniques": [{ "name": "Method Name", "description": "How to do it", "outcome": "What result to expect" }],
  "examples": [{ "title": "Case/Example Name", "description": "What happened", "keyTakeaway": "Lesson learned" }],
  "commonMistakes": [{ "mistake": "What people do wrong", "fix": "How to do it right" }],
  "misconceptions": [{ "myth": "What most people think", "truth": "What's actually true", "explanation": "Why the misconception exists", "shockScore": 1-10 }],
  "eli5": "Explain core concept using everyday analogy (food, Lego, sports, etc.)",
  "realWorldCases": [{ "who": "Person/Company", "what": "Specific usage", "impact": "Measurable result" }],
  "contrastMoments": ["Most believe X, but the twist is Y", "You'd think A causes B, but actually C does"],
  "lastingImpact": "How this topic changed the world or industry forever.",
  "platformNotes": {
    "tiktok": "Trending sounds or challenges to tie into",
    "youtube": "Searchability and thumbnail potential tips",
    "instagram": "Visual aesthetics or carousel potential"
  }
}`;
  }

  /**
   * Post-processes citations to ensure quality and recency
   * @private
   */
  _filterCitations(citations) {
    if (!Array.isArray(citations)) return [];

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    return citations.filter(url => {
      try {
        const urlObj = new URL(url);
        const domain = urlObj.hostname.replace('www.', '');

        // 1. Trusted Domain Check
        const isTrusted = TRUSTED_DOMAINS.some(trusted => domain.endsWith(trusted)) || 
                          domain.endsWith('.gov') || 
                          domain.endsWith('.edu') || 
                          domain.endsWith('.org');
        
        if (isTrusted) return true;

        // 2. Recency Check via URL pattern (rough guess)
        // Look for 2024, 2025, 2026 in path
        const currentYear = new Date().getFullYear();
        const years = [currentYear, currentYear - 1].join('|');
        const yearRegex = new RegExp(`/(?:${years})/`, 'i');
        
        if (yearRegex.test(urlObj.pathname)) return true;

        // 3. Fallback: If we can't prove it's old and it's not a known bad domain, keep it
        // but prioritize the above. For now, we'll be slightly lenient but favor strictness soon.
        return false; 
      } catch (e) {
        return false;
      }
    });
  }
}

// Export a singleton instance
export const perplexity = new PerplexityClient();
