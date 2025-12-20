// --- Heuristic Analysis Logic (No AI) ---

export function analyzeTone(text) {
  const questions = (text.match(/\?/g) || []).length;
  const exclamations = (text.match(/!/g) || []).length;
  const sentences = text.split(/[.!?]+/).length;
  const questionRatio = questions / sentences;
  const exciteRatio = exclamations / sentences;

  if (exciteRatio > 0.15) return "High Energy / Excited";
  if (questionRatio > 0.15) return "Inquisitive / Curious";
  return "Informative / Educational";
}

export function analyzePacing(transcript) {
  if (!transcript || transcript.length === 0) return "Unknown";

  const totalDuration = transcript[transcript.length - 1].offset + transcript[transcript.length - 1].duration;
  const totalWords = transcript.reduce((acc, curr) => acc + curr.text.split(' ').length, 0);
  const wpm = (totalWords / (totalDuration / 1000) * 60);

  if (wpm > 160) return "Fast-Paced";
  if (wpm < 130) return "Deliberate / Slow";
  return "Conversational / Moderate";
}

export function analyzeStructure(transcript) {
  if (!transcript || transcript.length === 0) return [];

  const totalDuration = transcript[transcript.length - 1].offset + transcript[transcript.length - 1].duration;
  const hookEnd = Math.min(15000, totalDuration * 0.15);
  const ctaStart = Math.max(totalDuration - 10000, totalDuration * 0.9);

  const getText = (start, end) => {
    return transcript
      .filter(t => t.offset >= start && t.offset < end)
      .map(t => t.text)
      .join(' ')
      .substring(0, 150) + "...";
  };

  return [
    { type: "Hook", time: "0-15s", desc: "Introduction & Hook", content: getText(0, hookEnd) },
    { type: "Body", time: "15s-End", desc: "Core Value Delivery", content: "Main explanation and details." },
    { type: "CTA", time: "End", desc: "Conclusion / Call to Action", content: getText(ctaStart, totalDuration + 5000) }
  ];
}

export function generateSummary(fullText) {
  if (!fullText) return "No summary available.";

  const sentences = fullText.split('. ');
  const first = sentences.slice(0, 3).join('. ') + '.';
  const middleIndex = Math.floor(sentences.length / 2);
  const middle = sentences.slice(middleIndex, middleIndex + 2).join('. ') + '.';
  const last = sentences.slice(-2).join('. ');

  return `<strong>Summary (Derived from Transcript):</strong><br><br>${first}<br><br>... ${middle} ...<br><br>${last}`;
}

