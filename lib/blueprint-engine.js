

import { Utils } from './utils';
import { AnalysisEngine } from './analysis-engine';
import { YoutubeTranscript } from 'youtube-transcript';

// Job States
export const JOB_STATES = {
    QUEUED: 'queued',
    FETCHING: 'fetching',
    TRANSCRIBING: 'transcribing',
    SEGMENTING: 'segmenting',
    CLASSIFYING: 'classifying',
    READY: 'ready',
    FAILED: 'failed'
};

// In-memory job store (Use Redis/DB in production)
// Global cache to survive hot reloads in dev
const globalForJobs = global;
if (!globalForJobs.blueprintJobs) {
    globalForJobs.blueprintJobs = new Map();
}
const jobs = globalForJobs.blueprintJobs;

export const BlueprintEngine = {
    /**
     * Start a new blueprint generation job
     * @param {Object} options - { videoUrl, niche, context }
     * @returns {Object} job - { id, status, eta }
     */
    async createJob({ videoIds, niche, context }) {
        const jobId = `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const job = {
            id: jobId,
            status: JOB_STATES.QUEUED,
            progress: 0,
            etaSeconds: 45,
            userInput: { videoIds, niche, context },
            result: null,
            error: null,
            createdAt: new Date().toISOString(),
            logs: []
        };

        jobs.set(jobId, job);

        // Start processing asynchronously (fire and forget)
        this.processJob(jobId);

        return {
            id: jobId,
            status: job.status,
            eta: job.etaSeconds
        };
    },

    /**
     * Get status of a specific job
     * @param {string} jobId 
     */
    getJob(jobId) {
        return jobs.get(jobId) || null;
    },

    /**
     * Main Async Processing Loop
     */
    async processJob(jobId) {
        const job = jobs.get(jobId);
        if (!job) return;

        try {
            // STEP 1: Fetching Metadata
            this.updateJob(jobId, JOB_STATES.FETCHING, 10, 'Fetching video metadata...');

            // Get the first video ID from the array
            const videoId = job.userInput.videoIds[0];

            // Fetch real video metadata from YouTube
            const videoMetadata = await this.fetchVideoMetadata(videoId);

            if (!videoMetadata) {
                throw new Error('Failed to fetch video metadata from YouTube');
            }

            // STEP 2: Transcribing
            this.updateJob(jobId, JOB_STATES.TRANSCRIBING, 30, 'Fetching transcript...');

            // Fetch real transcript using youtube-transcript.io API (same as main analysis)
            let transcript = [];
            let transcriptSource = 'mock';

            const apiToken = process.env.YOUTUBE_TRANSCRIPT_API_TOKEN;
            console.log('[BlueprintEngine] Transcript API token present:', !!apiToken);

            if (apiToken) {
                try {
                    console.log('[BlueprintEngine] Fetching transcript for video:', videoId);

                    const response = await fetch('https://www.youtube-transcript.io/api/transcripts', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Basic ${apiToken}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ ids: [videoId] })
                    });

                    console.log('[BlueprintEngine] Transcript API response status:', response.status);

                    if (response.ok) {
                        const data = await response.json();
                        let transcriptSegments = [];

                        // Parse the response (handle multiple formats)
                        if (Array.isArray(data) && data.length > 0) {
                            if (data[0].tracks && Array.isArray(data[0].tracks) && data[0].tracks.length > 0) {
                                transcriptSegments = data[0].tracks[0].transcript;
                            } else if (data[0].transcript && Array.isArray(data[0].transcript)) {
                                transcriptSegments = data[0].transcript;
                            } else if (Array.isArray(data[0])) {
                                transcriptSegments = data[0];
                            }
                        }

                        if (transcriptSegments && transcriptSegments.length > 0) {
                            // Normalize segments
                            transcript = transcriptSegments.map(segment => {
                                if (typeof segment === 'string') {
                                    return { text: segment, offset: 0, duration: 0 };
                                }
                                return {
                                    text: segment.text || '',
                                    offset: parseFloat(segment.offset || segment.start || 0),
                                    duration: parseFloat(segment.duration || segment.dur || 0)
                                };
                            });
                            transcriptSource = 'youtube-transcript.io';
                            console.log('[BlueprintEngine] Using REAL transcript with', transcript.length, 'items');
                        } else {
                            console.warn('[BlueprintEngine] No transcript segments in API response');
                            transcript = this.getMockTranscript(videoMetadata.duration);
                        }
                    } else {
                        console.warn('[BlueprintEngine] Transcript API error:', response.status);
                        transcript = this.getMockTranscript(videoMetadata.duration);
                    }
                } catch (error) {
                    console.warn('[BlueprintEngine] Transcript fetch error:', error.message);
                    transcript = this.getMockTranscript(videoMetadata.duration);
                }
            } else {
                // Fallback to youtube-transcript npm if no API token
                try {
                    const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
                    if (transcriptItems && transcriptItems.length > 0) {
                        transcript = transcriptItems.map(item => ({
                            text: item.text,
                            offset: item.offset / 1000,
                            duration: item.duration / 1000
                        }));
                        transcriptSource = 'youtube-transcript-npm';
                    } else {
                        transcript = this.getMockTranscript(videoMetadata.duration);
                    }
                } catch (error) {
                    console.warn('[BlueprintEngine] NPM library fallback error:', error.message);
                    transcript = this.getMockTranscript(videoMetadata.duration);
                }
            }

            // Log what we're using
            console.log('[BlueprintEngine] Transcript source:', transcriptSource);

            // STEP 3 & 4: Analysis (Segmentation + Retention + Classification)
            this.updateJob(jobId, JOB_STATES.SEGMENTING, 50, 'Analyzing scene structure...');

            // Run the full 5-step analysis pipeline
            const analysisResult = await AnalysisEngine.analyze(videoMetadata, transcript);

            await this.simulateDelay(2000); // UI pacing

            // COMPLETE
            job.result = {
                id: `bp_res_${Date.now()}`,
                sourceVideo: videoMetadata,
                scenes: analysisResult.scenes, // Now fully classified!
                heatmap: analysisResult.heatmap,
                structureTemplate: { name: "Viral Short Formula", type: "short_form" },
                generatedScript: null // Placeholder for next phase
            };

            this.updateJob(jobId, JOB_STATES.READY, 100, 'Blueprint ready!');


        } catch (error) {
            console.error(`Job ${jobId} failed:`, error);
            job.status = JOB_STATES.FAILED;
            job.error = error.message;
            job.progress = 0;
            jobs.set(jobId, job);
        }
    },

    updateJob(jobId, status, progress, logMessage) {
        const job = jobs.get(jobId);
        if (job) {
            job.status = status;
            job.progress = progress;
            if (logMessage) job.logs.push({ time: new Date().toISOString(), message: logMessage });
            jobs.set(jobId, job);
        }
    },

    simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    async fetchVideoMetadata(videoId) {
        try {
            console.log('[BlueprintEngine] Fetching metadata for video:', videoId);
            const API_KEY = process.env.YOUTUBE_API_KEY;
            console.log('[BlueprintEngine] API Key present:', !!API_KEY);
            if (!API_KEY) {
                console.error('[BlueprintEngine] YouTube API key not configured');
                return null;
            }

            const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoId}&key=${API_KEY}`;
            console.log('[BlueprintEngine] Fetching from URL...');
            const res = await fetch(url);
            console.log('[BlueprintEngine] Response status:', res.status);
            const data = await res.json();
            console.log('[BlueprintEngine] Data received, items count:', data.items?.length || 0);

            if (!data.items || data.items.length === 0) {
                console.error('[BlueprintEngine] Video not found or API error:', videoId);
                console.error('[BlueprintEngine] API Response:', data);
                return null;
            }

            const video = data.items[0];

            // Parse ISO 8601 duration to seconds
            const duration = this.parseDuration(video.contentDetails.duration);

            return {
                id: video.id,
                title: video.snippet.title,
                duration: duration,
                views: parseInt(video.statistics.viewCount || 0),
                likes: parseInt(video.statistics.likeCount || 0),
                channelId: video.snippet.channelId,
                channelTitle: video.snippet.channelTitle,
                description: video.snippet.description,
                publishedAt: video.snippet.publishedAt
            };
        } catch (error) {
            console.error('[BlueprintEngine] Error fetching video metadata:', error.message);
            console.error('[BlueprintEngine] Full error:', error);
            return null;
        }
    },

    parseDuration(isoDuration) {
        // Parse ISO 8601 duration (e.g., "PT1M30S" = 90 seconds)
        const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!match) return 0;

        const hours = parseInt(match[1] || 0);
        const minutes = parseInt(match[2] || 0);
        const seconds = parseInt(match[3] || 0);

        return hours * 3600 + minutes * 60 + seconds;
    },

    convertFullTextToItems(fullText, duration) {
        // Convert a full transcript text into timed items
        // This is a simple approximation - ideally we'd use the youtube-transcript library directly
        const words = fullText.split(' ');
        const wordsPerSecond = 2.5; // Average speaking rate
        const totalWords = words.length;
        const estimatedDuration = totalWords / wordsPerSecond;

        // Scale to actual duration
        const timeScale = duration / (estimatedDuration || 1);

        const items = [];
        let currentTime = 0;
        let currentChunk = [];
        const chunkSize = 15; // Words per chunk

        for (let i = 0; i < words.length; i++) {
            currentChunk.push(words[i]);

            if (currentChunk.length >= chunkSize || i === words.length - 1) {
                const text = currentChunk.join(' ');
                const segmentDuration = (currentChunk.length / wordsPerSecond) * timeScale;

                items.push({
                    text,
                    offset: currentTime,
                    duration: segmentDuration
                });

                currentTime += segmentDuration;
                currentChunk = [];
            }
        }

        return items;
    },

    getMockTranscript(duration) {
        // Generate a predictable mock transcript with timestamps
        const durationInt = Math.floor(duration);
        const items = [];
        let currentTime = 0;

        while (currentTime < durationInt) {
            const segDuration = 2 + Math.random() * 3; // 2-5s segments
            const endTime = Math.min(currentTime + segDuration, durationInt);

            let text = "This is some content.";
            if (currentTime < 5) text = "This is the hook that grabs attention!";
            else if (currentTime > durationInt - 10) text = "Make sure to subscribe for more tips.";
            else if (currentTime > 20 && currentTime < 25) text = "Here is the key conflict point.";

            items.push({
                text,
                offset: currentTime,
                duration: endTime - currentTime
            });
            currentTime = endTime;
        }
        return items;
    }
};
