import { GoogleGenerativeAI } from "@google/generative-ai";

const EMOTIONAL_TRIGGERS = [
    'shocking', 'insane', 'secret', 'revealed', 'mistake', 'don\'t', 'stop',
    'warning', 'truth', 'exposed', 'million', 'dollars', 'hack', 'trick', 'never'
];

export const ViralAnalysis = {
    // 1. Deterministic Hook Analysis (No API cost, instant)
    analyzeHook(title, description = '') {
        if (!title) return { score: 0, breakdown: [], suggestions: [] };

        let score = 50;
        const breakdown = [];
        const suggestions = [];
        const lowerTitle = title.toLowerCase();

        // Length
        if (title.length >= 30 && title.length <= 60) {
            score += 15;
            breakdown.push({ factor: "Optimal Length", score: "+15" });
        } else if (title.length < 30) {
            score -= 5;
            suggestions.push("Title is too short. Add context.");
        } else {
            score -= 5;
            suggestions.push("Title is too long. Keep key info visible.");
        }

        // Power Words
        const triggers = EMOTIONAL_TRIGGERS.filter(t => lowerTitle.includes(t));
        if (triggers.length > 0) {
            score += 15;
            breakdown.push({ factor: "Power Words", score: "+15" });
        } else {
            suggestions.push("Add power words like 'Secret' or 'Exposed'.");
        }

        // Negativity Bias
        if (['stop', 'don\'t', 'never', 'avoid'].some(w => lowerTitle.includes(w))) {
            score += 10;
            breakdown.push({ factor: "Negative Bias", score: "+10" });
        }

        // Numbers
        if (/\d/.test(title)) {
            score += 10;
            breakdown.push({ factor: "Specific Numbers", score: "+10" });
        }

        return {
            score: Math.min(100, Math.max(0, score)),
            breakdown,
            suggestions: suggestions.slice(0, 3)
        };
    },

    // 2. Real AI Pacing Analysis (Gemini)
    async analyzePacing(transcript) {
        if (!transcript || transcript.length < 50) return null;

        const prompt = `Analyze the pacing and emotional intensity of this video transcript.
Divide it into 3 segments: Hook (Start), Content (Middle), Payoff (End).
For each, rate "energy" (1-10).
Transcript: "${transcript.substring(0, 1500)}..."
Return JSON: { "segments": [{ "name": "Hook", "energy": 8 }, ...] }`;

        try {
            const response = await fetch('/api/gemini/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, modelName: "gemini-2.0-flash-exp" })
            });
            const data = await response.json();
            if (data.success) {
                const jsonMatch = data.data.match(/\{[\s\S]*\}/);
                if (jsonMatch) return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error("Pacing analysis error", e);
        }
        return null;
    },

    analyzeViralIngredients(video) {
        const ingredients = [];
        const likes = parseInt(video.statistics?.likeCount || 0);
        const views = parseInt(video.statistics?.viewCount || 0);

        if (views > 0 && (likes / views) > 0.04) {
            ingredients.push({ title: "High Engagement", description: ">4% Like-to-View ratio", icon: "fa-fire", color: "#ef4444", detected: true });
        } else {
            ingredients.push({ title: "High Engagement", description: "Low engagement ratio", icon: "fa-fire", color: "#9ca3af", detected: false });
        }

        // Add more ingredients as needed
        ingredients.push({ title: "Strong Hook", description: "Title < 60 chars", icon: "fa-magnet", color: "#8b5cf6", detected: video.snippet?.title?.length <= 60 });

        return ingredients;
    },

    generateViralSummary(video, ingredients) {
        const detected = ingredients.filter(i => i.detected).length;
        const reasons = ingredients.filter(i => i.detected).map(i => i.title);
        if (reasons.length === 0) reasons.push("No specific viral patterns detected yet.");

        return {
            headline: detected >= 2 ? "High Viral Potential" : "Moderate Potential",
            reasons,
            hookSuggestions: []
        };
    },

    extractReplicationData(video) {
        // Deterministic extraction
        return {
            titleStructure: video.snippet?.title.replace(/\d+/g, '[#]'),
            topic: video.snippet?.title,
            publishDay: 'Monday', // Placeholder until date analysis included
            publishHour: '18:00'
        };
    }
};
