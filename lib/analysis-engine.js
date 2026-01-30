
import { SceneSegmenter } from './scene-segmenter.js';

export const AnalysisEngine = {
    /**
     * Run full analysis pipeline on a video
     * @param {Object} video - Metadata { id, title, duration }
     * @param {Array} transcript - Transcript items
     */
    async analyze(video, transcript) {
        // Step 1: Segment
        const scenes = SceneSegmenter.segment(transcript, video.duration);

        // Step 2: Fetch Retention Proxy (Heatmap)
        const heatmap = await this.fetchRetentionHeatmap(video.id);

        // Step 3 & 4: Interpolate & Compute Deltas
        const enrichedScenes = this.computeSceneMetrics(scenes, heatmap, video.duration);

        // Step 5: Classify
        const classifiedScenes = this.classifyScenes(enrichedScenes);

        return {
            scenes: classifiedScenes,
            video,
            heatmap
        };
    },

    /**
     * Mock fetching "Most Replayed" heatmap (100 points, 0-1.0 normalized)
     * In prod, this would scrape the graph from YouTube UI
     */
    async fetchRetentionHeatmap(videoId) {
        // Simulate a viral curve: High start, dip, steady rise (conflict), peak (payoff), drop
        const points = 100;
        const curve = [];

        for (let i = 0; i < points; i++) {
            const progress = i / points;
            let val = 0.5;

            if (progress < 0.1) {
                // Hook: Starts high
                val = 0.8 + (Math.random() * 0.2);
            } else if (progress < 0.3) {
                // Context dip
                val = 0.4 + (Math.random() * 0.1);
            } else if (progress < 0.8) {
                // Rising action
                val = 0.4 + ((progress - 0.3) * 0.8); // Rise from 0.4 to 0.8
            } else if (progress < 0.95) {
                // Payoff peak
                val = 0.9 + (Math.random() * 0.1);
            } else {
                // Outro drop
                val = 0.2;
            }
            curve.push(val);
        }
        return curve;
    },

    computeSceneMetrics(scenes, heatmap, totalDuration) {
        const heatmapPoints = heatmap.length; // usually 100

        return scenes.map(scene => {
            // Map scene time rang to heatmap indices
            const startIdx = Math.floor((scene.startTime / totalDuration) * heatmapPoints);
            const endIdx = Math.min(heatmapPoints, Math.ceil((scene.endTime / totalDuration) * heatmapPoints));

            // Get data points for this scene
            const scenePoints = heatmap.slice(startIdx, endIdx);

            // Calc avg retention for this scene
            const avgRetention = scenePoints.length > 0
                ? scenePoints.reduce((a, b) => a + b, 0) / scenePoints.length
                : 0.5;

            // Simple slope (end - start)
            const retentionDelta = scenePoints.length > 0
                ? scenePoints[scenePoints.length - 1] - scenePoints[0]
                : 0;

            return {
                ...scene,
                metrics: {
                    avgRetention,
                    retentionDelta,
                    peakRetention: Math.max(...scenePoints, 0)
                }
            };
        });
    },

    classifyScenes(scenes) {
        // Classify based on position and retention data
        return scenes.map((scene, index) => {
            let type = 'content';
            let confidence = 0.6;
            const { avgRetention, retentionDelta, peakRetention } = scene.metrics;
            const isFirst = index === 0;
            const isLast = index === scenes.length - 1;

            if (isFirst) {
                type = 'hook';
                confidence = avgRetention > 0.7 ? 0.9 : 0.7; // Validated by high retention
            } else if (isLast) {
                type = 'cta';
            } else {
                // Logic:
                // Steady rise = Rising Action / Conflict
                // High peak = Payoff
                // Low avg = Context

                if (peakRetention > 0.85) {
                    type = 'payoff'; // Likely the climax
                    confidence = 0.8;
                } else if (retentionDelta > 0.1) {
                    type = 'conflict'; // Rising interest
                    confidence = 0.75;
                } else if (avgRetention < 0.5) {
                    type = 'context'; // Borning part / setup
                }
            }

            return {
                ...scene,
                type,
                confidence,
                whyItWorks: this.generateWhyItWorks(type, scene.metrics) // Deterministic explanation
            };
        });
    },

    generateWhyItWorks(type, metrics) {
        // Fallback explanation based on data
        if (type === 'hook') return metrics.avgRetention > 0.8
            ? "Strong Hook: High retention indicates immediate attention grabber."
            : "Hook: Establishes premise.";

        if (type === 'conflict') return "Rising Interest: Audience retention increases during this segment.";
        if (type === 'payoff') return "Viral Peak: This scene contains the video's highest engagement moment.";
        if (type === 'context') return "Setup: Necessary info delivery, slightly lower engagement.";
        return "Core Content";
    }
};
