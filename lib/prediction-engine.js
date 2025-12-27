import { tokenize, removeStopWords, jaccardSimilarity } from './text-analysis';
import { extractDominantColors, colorSimilarity } from './image-analysis';
import { Storage } from './storage';

export function extractFeatures(video) {
    const titleTokens = tokenize(video.title);
    const keywords = removeStopWords(titleTokens);

    return {
        title: video.title,
        titleLength: video.title.length,
        titleWords: keywords,
        hasNumbers: /\d/.test(video.title),
        hasEmoji: /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(video.title),
        hasQuestion: /\?/.test(video.title),
        hasExclamation: /!/.test(video.title),
        category: video.category || 'general',
        scheduledDate: video.scheduledDate ? new Date(video.scheduledDate) : new Date(),
        scheduledTime: video.scheduledTime || '12:00',
        thumbnail: video.thumbnail,
        script: video.script || '',
        thumbnailAnalysis: video.thumbnailAnalysis || null
    };
}

export function calculateSimilarity(video1Features, video2Features) {
    let score = 0;

    // Title similarity (40% weight)
    const titleSim = jaccardSimilarity(video1Features.titleWords, video2Features.titleWords);
    score += titleSim * 0.4;

    // Category match (20% weight)
    if (video1Features.category === video2Features.category) {
        score += 0.2;
    }

    // Title characteristics (15% weight)
    let charScore = 0;
    if (video1Features.hasNumbers === video2Features.hasNumbers) charScore += 0.33;
    if (video1Features.hasEmoji === video2Features.hasEmoji) charScore += 0.33;
    if (video1Features.hasQuestion === video2Features.hasQuestion) charScore += 0.34;
    score += charScore * 0.15;

    // Day of week match (10% weight)
    const day1 = video1Features.scheduledDate.getDay();
    const day2 = video2Features.scheduledDate.getDay();
    if (day1 === day2) {
        score += 0.1;
    }

    // Thumbnail similarity (15% weight) - if available
    if (video1Features.thumbnailAnalysis && video2Features.thumbnailAnalysis) {
        const thumbSim = colorSimilarity(
            video1Features.thumbnailAnalysis.dominant,
            video2Features.thumbnailAnalysis.dominant
        );
        score += thumbSim * 0.15;
    }

    return score;
}

export function findSimilarVideos(newVideo, history) {
    const newFeatures = extractFeatures(newVideo);

    return history
        .map(video => {
            const features = extractFeatures(video);
            const similarity = calculateSimilarity(newFeatures, features);
            return {
                video,
                similarity,
                features
            };
        })
        .filter(v => v.similarity > 0.2)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 15);
}

export function calculateWeightedAverage(values, weights) {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    if (totalWeight === 0) return 0;

    const weightedSum = values.reduce((sum, val, i) => sum + val * weights[i], 0);
    return weightedSum / totalWeight;
}

export function calculateConfidence(similarCount) {
    if (similarCount >= 10) return 'HIGH';
    if (similarCount >= 5) return 'MEDIUM';
    if (similarCount >= 2) return 'LOW';
    return 'VERY LOW';
}

export async function getLLMInsights(video, similarVideos) {
    try {
        const prompt = `Analyze this video concept for performance prediction:

Title: "${video.title}"
Category: ${video.category || 'general'}
Scheduled: ${new Date(video.scheduledDate).toLocaleDateString()} at ${video.scheduledTime}
${video.script ? `Script/Outline Preview:\n"${video.script.slice(0, 1000)}..."\n` : ''}

${similarVideos.length > 0 ? `Similar successful videos from history:
${similarVideos.slice(0, 5).map((v, i) =>
            `${i + 1}. "${v.video.title}" (${formatNumber(v.video.views || 0)} views, similarity: ${(v.similarity * 100).toFixed(0)}%)`
        ).join('\n')}` : `No historical data available. Please analyze based on general viral trends on YouTube/social media for this niche.`}

Provide a JSON response with:
1. titleQuality: score from 1-10
2. improvements: array of 2-3 specific title ${video.script ? 'or script' : ''} improvement suggestions
3. trendAlignment: percentage (0-100) indicating how well this aligns with current trends
4. hookStrength: score from 1-10 for the opening hook (based on title${video.script ? ' and script' : ''})
5. recommendations: array of 3 specific, actionable recommendations
6. engagement: predicted engagement rate as a percentage string (e.g., "8.2%")

Return ONLY valid JSON, no markdown formatting.`;

        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            // Try to parse JSON from response
            const jsonMatch = data.data.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        }

        // Fallback if LLM fails
        return {
            titleQuality: 7,
            improvements: ['Consider adding specific numbers or timeframes', 'Make the benefit more explicit'],
            trendAlignment: 75,
            hookStrength: 7,
            recommendations: [
                'Post during peak engagement hours',
                'Use a brighter, more eye-catching thumbnail',
                'Consider A/B testing different title variations'
            ],
            engagement: '7.5%'
        };
    } catch (error) {
        console.error('LLM insights error:', error);
        // Return fallback
        return {
            titleQuality: 7,
            improvements: ['Optimize title for clarity'],
            trendAlignment: 70,
            hookStrength: 7,
            recommendations: ['Test different posting times'],
            engagement: '7.0%'
        };
    }
}

export async function predictPerformance(video, history) {
    // 1. Find similar videos
    const similarVideos = findSimilarVideos(video, history);



    // 2. Pattern-based prediction
    let basePrediction;

    if (similarVideos.length > 0) {
        // Deterministic: Use historical patterns
        const weights = similarVideos.map((v, i) =>
            v.similarity * Math.exp(-i * 0.1) // Exponential decay by rank
        );

        const views = similarVideos.map(v => parseInt(v.video.views) || 0);
        const weightedAvg = calculateWeightedAverage(views, weights);

        basePrediction = {
            predicted: Math.round(weightedAvg),
            range: {
                min: Math.round(weightedAvg * 0.7),
                max: Math.round(weightedAvg * 1.3)
            },
            confidence: calculateConfidence(similarVideos.length)
        };
    } else {
        // Probabilistic: Zero-shot LLM prediction only (Mock baseline)
        basePrediction = {
            predicted: 1000, // Baseline for new channels
            range: {
                min: 100,
                max: 5000
            },
            confidence: 'AI ESTIMATE'
        };
    }

    // 3. Get LLM enhancement
    const llmInsights = await getLLMInsights(video, similarVideos);

    // 4. Adjust prediction based on LLM title quality
    const titleMultiplier = llmInsights.titleQuality / 10;

    // For zero-shot, heavily rely on the LLM's engagement prediction if possible, or quality score
    let adjustedPrediction;
    if (similarVideos.length > 0) {
        adjustedPrediction = Math.round(
            basePrediction.predicted * (0.7 + titleMultiplier * 0.3)
        );
    } else {
        // Pure AI estimation scaling
        // If LLM thinks it's high quality (8/10), multiply baseline by 5x
        // If low quality (3/10), multiply by 0.5x
        adjustedPrediction = Math.round(
            basePrediction.predicted * (titleMultiplier * titleMultiplier * 5)
        );
    }

    return {
        predicted: adjustedPrediction,
        range: {
            min: Math.round(adjustedPrediction * 0.5),
            max: Math.round(adjustedPrediction * 2.5) // Wider range for AI estimates
        },
        confidence: basePrediction.confidence,
        similarVideos: similarVideos.slice(0, 5),
        llmInsights
    };
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

export function getVideoHistory() {
    // Get videos from storage (you may need to adjust this based on your data structure)
    const creators = Storage.get('sa_creators', []);
    const allVideos = [];

    // This is a simplified version - you'll need to adapt based on how you store video data
    creators.forEach(creator => {
        if (creator.videos) {
            creator.videos.forEach(video => {
                allVideos.push({
                    ...video,
                    category: creator.category || 'general',
                    platform: creator.platform
                });
            });
        }
    });

    return allVideos;
}
