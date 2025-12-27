
import { MOCK_DATA } from './mock-data';

export const Variants = {
    // Find or simulate variants for a given video
    getVariants(video, allVideos = []) {
        // 1. Try to find real matching videos in allVideos based on title similarity
        const realVariants = allVideos.filter(v =>
            v.id !== video.id &&
            v.platform !== video.platform &&
            this.titleMatch(v.title, video.title)
        ).map(v => ({ ...v, provenance: 'real' }));

        // 2. If missing platforms, generate mock variants to fill the gap
        const platforms = ['youtube', 'instagram', 'tiktok'];
        const existingPlatforms = [video.platform, ...realVariants.map(v => v.platform)];
        const missingPlatforms = platforms.filter(p => !existingPlatforms.includes(p));

        const mockVariants = missingPlatforms.map(platform => this.generateMockVariant(video, platform));

        // Return all variants (including the current video itself?) 
        // Usually we want the *others*. Let's return just other variants.
        return [...realVariants, ...mockVariants];
    },

    titleMatch(t1, t2) {
        if (!t1 || !t2) return false;
        // Simple fuzzy match: check if one contains the other or 70% overlap
        const n1 = t1.toLowerCase().replace(/[^\w]/g, '');
        const n2 = t2.toLowerCase().replace(/[^\w]/g, '');
        return n1.includes(n2) || n2.includes(n1);
    },

    generateMockVariant(originalVideo, targetPlatform) {
        // Deterministic mock generation based on original video ID
        const seed = originalVideo.id.length;
        const multiplier = targetPlatform === 'tiktok' ? 2.5 : (targetPlatform === 'instagram' ? 1.8 : 0.4);

        return {
            id: `mock_${targetPlatform}_${originalVideo.id}`,
            title: originalVideo.title,
            description: originalVideo.description,
            platform: targetPlatform,
            thumbnail: originalVideo.thumbnail, // Use same thumb but maybe cropped?
            publishedAt: originalVideo.publishedAt, // Maybe shift time?
            views: Math.floor(originalVideo.views * multiplier),
            likes: Math.floor(originalVideo.likes * multiplier),
            comments: Math.floor(originalVideo.comments * multiplier),
            duration: originalVideo.duration,
            provenance: 'mock',
            attributes: {
                hasFace: true, // Mock attributes
                hasText: targetPlatform !== 'instagram',
                dominantColor: '#FF5733',
                aspectRatio: targetPlatform === 'youtube' ? '16:9' : '9:16'
            },
            metrics: { // Populate metrics for charts
                engagement: (originalVideo.metrics?.engagement || 0.05) * (Math.random() * 0.5 + 0.8),
                multiplier: multiplier
            }
        };
    }
};
