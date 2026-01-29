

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
    async createJob({ videos, niche, context }) {
        const jobId = `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const job = {
            id: jobId,
            status: JOB_STATES.QUEUED,
            progress: 0,
            etaSeconds: 45,
            userInput: { videos, niche, context },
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

            // Get the first video info from the array
            const videoInfo = job.userInput.videos[0];
            let platform = videoInfo.platform || 'youtube';
            let videoIdentifier = videoInfo.id;

            console.log(`[BlueprintEngine] Processing ${platform} video: ${videoIdentifier}`);

            let videoMetadata = null;
            let transcript = [];
            let transcriptSource = 'none';

            if (platform === 'youtube') {
                // Robust ID extraction (copied from BlueprintStudio logic)
                if (videoIdentifier.includes('youtube.com') || videoIdentifier.includes('youtu.be')) {
                     videoIdentifier = videoIdentifier
                        .replace('https://youtu.be/', '')
                        .replace('http://youtu.be/', '')
                        .replace('https://www.youtube.com/watch?v=', '')
                        .replace('http://www.youtube.com/watch?v=', '')
                        .replace('https://www.youtube.com/shorts/', '')
                        .replace('http://www.youtube.com/shorts/', '')
                        .replace('https://youtube.com/shorts/', '')
                        .replace('https://youtube.com/watch?v=', '')
                        .split('?')[0].split('&')[0];
                     console.log('[BlueprintEngine] Extracted YouTube ID:', videoIdentifier);
                }

                videoMetadata = await this.fetchVideoMetadata(videoIdentifier);
                if (!videoMetadata) throw new Error('Failed to fetch video metadata from YouTube');
            } else if (platform === 'instagram') {
                videoMetadata = await this.fetchInstagramMetadata(videoIdentifier);
                if (!videoMetadata) throw new Error('Failed to fetch video metadata from Instagram');
            } else if (platform === 'tiktok') {
                videoMetadata = await this.fetchTikTokMetadata(videoIdentifier);
                if (!videoMetadata) throw new Error('Failed to fetch video metadata from TikTok');
            }

            // STEP 2: Transcribing
            this.updateJob(jobId, JOB_STATES.TRANSCRIBING, 30, 'Fetching transcript...');

            if (platform === 'youtube') {
                const ytTranscriptData = await this.fetchYouTubeTranscript(videoIdentifier, videoMetadata.duration);
                transcript = ytTranscriptData.transcript;
                transcriptSource = ytTranscriptData.source;
            } else if (platform === 'instagram') {
                transcript = await this.fetchInstagramTranscript(videoIdentifier, videoMetadata.description || '');
                transcriptSource = 'scrapecreators-ig';
            } else if (platform === 'tiktok') {
                transcript = await this.fetchTikTokTranscript(videoIdentifier, videoMetadata.description || '');
                transcriptSource = 'scrapecreators-tt';
            }

            // Fallback for empty transcripts
            if (!transcript || transcript.length === 0) {
                console.log('[BlueprintEngine] No transcript found, using mock fallback');
                transcript = this.getMockTranscript(videoMetadata.duration);
                transcriptSource = 'mock-fallback';
            }

            // Log what we're using
            console.log('[BlueprintEngine] Final transcript source:', transcriptSource);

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
            if (!API_KEY) {
                console.error('[BlueprintEngine] YouTube API key not configured');
                return null;
            }

            const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoId}&key=${API_KEY}`;
            const res = await fetch(url);
            const data = await res.json();

            if (!data.items || data.items.length === 0) {
                console.error('[BlueprintEngine] Video not found or API error:', videoId);
                return null;
            }

            const video = data.items[0];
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
            return null;
        }
    },

    async fetchYouTubeTranscript(videoId, duration) {
        let transcript = [];
        let source = 'none';

        const apiToken = process.env.YOUTUBE_TRANSCRIPT_API_TOKEN;
        if (apiToken) {
            try {
                const response = await fetch('https://www.youtube-transcript.io/api/transcripts', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Basic ${apiToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ ids: [videoId] })
                });

                if (response.ok) {
                    const data = await response.json();
                    let segments = [];
                    if (Array.isArray(data) && data.length > 0) {
                        segments = data[0].tracks?.[0]?.transcript || data[0].transcript || data[0];
                    }

                    if (Array.isArray(segments) && segments.length > 0) {
                        transcript = segments.map(s => ({
                            text: s.text || s,
                            offset: parseFloat(s.offset || s.start || 0),
                            duration: parseFloat(s.duration || s.dur || 0)
                        }));
                        source = 'youtube-transcript-io';
                    }
                }
            } catch (e) {
                console.warn('[BlueprintEngine] YT API error:', e.message);
            }
        }

        if (transcript.length === 0) {
            try {
                const items = await YoutubeTranscript.fetchTranscript(videoId);
                transcript = items.map(i => ({
                    text: i.text,
                    offset: i.offset / 1000,
                    duration: i.duration / 1000
                }));
                source = 'youtube-transcript-npm';
            } catch (e) {
                console.warn('[BlueprintEngine] YT NPM error:', e.message);
            }
        }

        return { transcript, source };
    },

    async fetchInstagramMetadata(url) {
        // In prod, call ScrapeCreators or similar
        // For now, return structured data from URL/heuristic
        return {
            id: url,
            title: `Instagram Reel: ${url.split('/').pop()}`,
            duration: 30, // Default for reels
            views: 0,
            likes: 0,
            description: "Fetching IG description..."
        };
    },

    async fetchInstagramTranscript(url, description) {
        try {
            console.log('[BlueprintEngine] Fetching IG transcript:', url);
            const API_KEY = process.env.SUPADATA_API_KEY;

            // 1. Initial Request
            const res = await fetch(`https://api.supadata.ai/v1/transcript?url=${encodeURIComponent(url)}&text=true&mode=auto`, {
                headers: { 'x-api-key': API_KEY || '' }
            });

            if (!res.ok) throw new Error(`Supadata error: ${res.status}`);

            const data = await res.json();
            let text = '';

            // 2. Handle Async Job
            if (data.jobId) {
                console.log(`[BlueprintEngine] IG Job ID: ${data.jobId}`);
                text = await this.pollSupadataJob(data.jobId, API_KEY);
            } else {
                text = data.content || data.transcript || data.text || '';
            }

            return this.convertFullTextToItems(text, 30);
        } catch (e) {
            console.warn('[BlueprintEngine] IG Transcript error:', e.message);
        }
        return this.convertFullTextToItems(description, 30);
    },

    async fetchTikTokMetadata(url) {
        return {
            id: url,
            title: `TikTok Video: ${url.split('/').pop()}`,
            duration: 15, // Default for tiktok
            views: 0,
            likes: 0,
            description: "Fetching TikTok description..."
        };
    },

    async fetchTikTokTranscript(url, description) {
        try {
            console.log('[BlueprintEngine] Fetching TT transcript:', url);
            const API_KEY = process.env.SUPADATA_API_KEY;

            const res = await fetch(`https://api.supadata.ai/v1/transcript?url=${encodeURIComponent(url)}&text=true&mode=auto`, {
                headers: { 'x-api-key': API_KEY || '' }
            });

            if (!res.ok) throw new Error(`Supadata error: ${res.status}`);

            const data = await res.json();
            let text = '';

            if (data.jobId) {
                console.log(`[BlueprintEngine] TT Job ID: ${data.jobId}`);
                text = await this.pollSupadataJob(data.jobId, API_KEY);
            } else {
                text = data.content || data.transcript || data.text || '';
            }

            return this.convertFullTextToItems(text, 15);
        } catch (e) {
            console.warn('[BlueprintEngine] TT Transcript error:', e.message);
        }
        return this.convertFullTextToItems(description, 15);
    },

    async pollSupadataJob(jobId, apiKey) {
        const POLL_INTERVAL = 2000;
        const MAX_ATTEMPTS = 30;

        for (let i = 0; i < MAX_ATTEMPTS; i++) {
            await new Promise(r => setTimeout(r, POLL_INTERVAL));
            try {
                const res = await fetch(`https://api.supadata.ai/v1/transcript/${jobId}`, {
                    headers: { 'x-api-key': apiKey || '' }
                });
                const data = await res.json();
                if (data.status === 'completed') return data.content || '';
                if (data.status === 'failed') throw new Error(data.error || 'Job failed');
            } catch (e) {
                console.warn(`[BlueprintEngine] Poll error: ${e.message}`);
            }
        }
        throw new Error('Timeout polling Supadata');
    },

    parseDuration(isoDuration) {
        // Parse ISO 8601 duration
        const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!match) return 0;
        return (parseInt(match[1] || 0) * 3600) + (parseInt(match[2] || 0) * 60) + parseInt(match[3] || 0);
    },

    convertFullTextToItems(fullText, duration) {
        if (!fullText) return [];
        const textStr = typeof fullText === 'string' ? fullText : JSON.stringify(fullText);
        const words = textStr.split(' ');
        const totalWords = words.length;
        const timePerWord = duration / (totalWords || 1);
        const items = [];
        const chunkSize = 10;

        for (let i = 0; i < words.length; i += chunkSize) {
            const chunk = words.slice(i, i + chunkSize);
            items.push({
                text: chunk.join(' '),
                offset: i * timePerWord,
                duration: chunk.length * timePerWord
            });
        }
        return items;
    },

    getMockTranscript(duration) {
        const items = [];
        let curr = 0;
        while (curr < duration) {
            const dur = Math.min(3, duration - curr);
            items.push({ text: "Speaking content...", offset: curr, duration: dur });
            curr += dur;
        }
        return items;
    }
};

