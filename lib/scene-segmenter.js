
// Hybrid Scene Segmentation Logic
// Combines transcript timing, silence duration, and semantic breaks

const CONFIG = {
    GAP_THRESHOLD_MS: 1500,    // 1.5s gap = new scene candidate
    MIN_SCENE_DURATION: 3,     // Scenes < 3s are too short (merge them)
    MAX_SCENE_DURATION: 20,    // For short form, scenes > 20s usually have sub-scenes
    SHORT_FORM_MAX_TOTAL: 60,  // Definition of short form
    TARGET_SCENE_COUNT: 4      // Ideal for shorts (Hook, Content, Content, CTA)
};

export const SceneSegmenter = {
    /**
     * Segment a video into scenes based on available signals
     * @param {Object} transcript - Array of { text, start, duration } (YouTube format)
     * @param {number} videoDuration - in seconds
     * @returns {Array} scenes - [{ start, end, transcriptChunk }]
     */
    segment(transcriptItems, videoDuration) {
        if (!transcriptItems || transcriptItems.length === 0) {
            return this.getFallbackSegments(videoDuration);
        }

        // 1. Detect Raw Breaks based on timestamp gaps
        let rawScenes = this.detectTimestampBreaks(transcriptItems);

        // 2. Refine: Merge very short scenes
        let refinedScenes = this.mergeShortScenes(rawScenes);

        // 3. Refine: Split very long scenes (heuristic)
        refinedScenes = this.splitLongScenes(refinedScenes);

        // 4. Final Polish: Ensure coverage of full duration
        return this.finalizeSegments(refinedScenes, videoDuration);
    },

    detectTimestampBreaks(items) {
        const scenes = [];
        let currentScene = {
            startTime: items[0].offset,
            items: [items[0]]
        };

        for (let i = 1; i < items.length; i++) {
            const prevItem = items[i - 1];
            const currItem = items[i];

            const prevEnd = prevItem.offset + prevItem.duration;
            const gap = currItem.offset - prevEnd;

            // Signal: Significant Audio Gap (Silence)
            const isSilence = gap > (CONFIG.GAP_THRESHOLD_MS / 1000); // 1.5s

            // Signal: Sentence Completion (basic regex)
            const prevText = prevItem.text.trim();
            const isSentenceEnd = /[.!?]$/.test(prevText);

            if (isSilence || isSentenceEnd) {
                // Close current scene
                currentScene.endTime = prevEnd;
                scenes.push(currentScene);

                // Start new scene
                currentScene = {
                    startTime: currItem.offset,
                    items: [currItem]
                };
            } else {
                currentScene.items.push(currItem);
            }
        }

        // Close last scene
        const lastItem = currentScene.items[currentScene.items.length - 1];
        currentScene.endTime = lastItem.offset + lastItem.duration;
        scenes.push(currentScene);

        return scenes;
    },

    mergeShortScenes(scenes) {
        if (scenes.length <= 1) return scenes;

        const merged = [];
        let buffer = scenes[0];

        for (let i = 1; i < scenes.length; i++) {
            const current = scenes[i];
            const bufferDuration = buffer.endTime - buffer.startTime;

            if (bufferDuration < CONFIG.MIN_SCENE_DURATION) {
                // Merge current into buffer
                buffer.items = buffer.items.concat(current.items);
                buffer.endTime = current.endTime;
            } else {
                merged.push(buffer);
                buffer = current; // Reset buffer
            }
        }
        merged.push(buffer);

        return merged;
    },

    splitLongScenes(scenes) {
        // Simple logic: if a scene is super long (>MAX), split it halfway
        // In v2: use semantic topic shift (LLM) for smart splitting
        return scenes.flatMap(scene => {
            const duration = scene.endTime - scene.startTime;
            if (duration > CONFIG.MAX_SCENE_DURATION) {
                const midPoint = scene.startTime + (duration / 2);

                // Find split index in items
                const splitIdx = scene.items.findIndex(item => item.offset > midPoint);

                if (splitIdx > 0) {
                    const firstHalfItems = scene.items.slice(0, splitIdx);
                    const secondHalfItems = scene.items.slice(splitIdx);

                    return [
                        {
                            startTime: scene.startTime,
                            endTime: firstHalfItems[firstHalfItems.length - 1].offset + firstHalfItems[firstHalfItems.length - 1].duration,
                            items: firstHalfItems
                        },
                        {
                            startTime: secondHalfItems[0].offset,
                            endTime: scene.endTime,
                            items: secondHalfItems
                        }
                    ];
                }
            }
            return scene;
        });
    },

    finalizeSegments(scenes, totalDuration) {
        // Convert internal item structure to final API structure
        return scenes.map((s, index) => {
            const text = s.items.map(i => i.text).join(' ');
            return {
                sceneNumber: index + 1,
                timestamp: this.formatTime(s.startTime),
                endTimestamp: this.formatTime(s.endTime),
                startTime: s.startTime,
                endTime: s.endTime,
                durationSeconds: Math.round(s.endTime - s.startTime),
                transcript: text
            };
        });
    },

    getFallbackSegments(duration) {
        // v1 Fallback pattern for Shorts
        if (duration < 60) {
            return [
                { sceneNumber: 1, startTime: 0, endTime: 5, type: 'hook', description: 'Video Hook' },
                { sceneNumber: 2, startTime: 5, endTime: duration - 10, type: 'content', description: 'Core Content' },
                { sceneNumber: 3, startTime: duration - 10, endTime: duration, type: 'cta', description: 'Call to Action' }
            ].map(s => ({
                ...s,
                timestamp: this.formatTime(s.startTime),
                endTimestamp: this.formatTime(s.endTime),
                durationSeconds: Math.round(s.endTime - s.startTime),
                transcript: ''
            }));
        }

        // Generic fallback for longer vids
        const segmentLen = Math.floor(duration / 4);
        return Array(4).fill(0).map((_, i) => ({
            sceneNumber: i + 1,
            startTime: i * segmentLen,
            endTime: (i + 1) * segmentLen,
            timestamp: this.formatTime(i * segmentLen),
            endTimestamp: this.formatTime((i + 1) * segmentLen),
            durationSeconds: segmentLen,
            transcript: ''
        }));
    },

    formatTime(seconds) {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min}:${sec.toString().padStart(2, '0')}`;
    }
};
