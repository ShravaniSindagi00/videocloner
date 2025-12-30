/**
 * Scoring System for Channel Discovery
 * Composite scoring with relevance, followers, location, activity, and engagement
 */

// Minimum follower threshold - soft filter (used for scoring, not hard exclusion)
export const MIN_FOLLOWERS = 1000;

// Maximum followers for scaling (to prevent mega-channels from dominating)
const MAX_FOLLOWERS_SCALE = 10000000; // 10M

// Scoring weights (must sum to 1.0)
const WEIGHTS = {
    relevance: 0.30,
    followers: 0.30,
    location: 0.20,
    activity: 0.15,
    engagement: 0.05
};

/**
 * Calculate composite score for a profile
 * @param {Object} profile - Profile with stats
 * @param {Object} matchResult - Output from queryParser.matchProfile()
 * @param {Object} options - Additional scoring options
 * @returns {Object} Scoring breakdown and final score
 */
export function calculateScore(profile, matchResult, options = {}) {
    const scores = {};

    // 1. Relevance Score (0-100)
    scores.relevance = matchResult.topicScore || 0;

    // 2. Follower Score (0-100), logarithmic scale
    const followers = profile.followers || 0;
    if (followers < MIN_FOLLOWERS) {
        // Below threshold - give partial score based on how close they are
        scores.followers = Math.max(0, (followers / MIN_FOLLOWERS) * 30); // Max 30 if below threshold
    } else {
        // Log scale: log10(1K) = 3, log10(10M) = 7
        // Normalize to 30-100 range (reserve 0-30 for below-threshold)
        const logFollowers = Math.log10(Math.min(followers, MAX_FOLLOWERS_SCALE));
        const minLog = Math.log10(MIN_FOLLOWERS); // 3
        const maxLog = Math.log10(MAX_FOLLOWERS_SCALE); // 7
        scores.followers = 30 + Math.min(70, ((logFollowers - minLog) / (maxLog - minLog)) * 70);
    }

    // 3. Location Score (0-100)
    scores.location = matchResult.locationScore || 50; // 50 = neutral if no location in query

    // 4. Activity Score (0-100)
    scores.activity = calculateActivityScore(profile);

    // 5. Engagement Score (0-100)
    scores.engagement = calculateEngagementScore(profile);

    // Calculate weighted final score
    const finalScore =
        (scores.relevance * WEIGHTS.relevance) +
        (scores.followers * WEIGHTS.followers) +
        (scores.location * WEIGHTS.location) +
        (scores.activity * WEIGHTS.activity) +
        (scores.engagement * WEIGHTS.engagement);

    return {
        scores,
        weights: WEIGHTS,
        finalScore: Math.round(finalScore * 10) / 10, // Round to 1 decimal
        passesThreshold: followers >= MIN_FOLLOWERS,
        matchReason: matchResult.matchReason
    };
}

/**
 * Calculate activity score based on recency
 * @param {Object} profile - Profile with lastPostDate or similar
 * @returns {number} Score 0-100
 */
function calculateActivityScore(profile) {
    // Check for last post date
    const lastPost = profile.lastPostDate || profile.lastVideoDate || profile.publishedAt;

    if (!lastPost) {
        return 50; // Unknown, assume moderate activity
    }

    const daysSincePost = Math.floor((Date.now() - new Date(lastPost).getTime()) / (1000 * 60 * 60 * 24));

    // Scoring tiers
    if (daysSincePost <= 7) return 100;      // Active in last week
    if (daysSincePost <= 30) return 85;      // Active in last month
    if (daysSincePost <= 90) return 60;      // Active in last 3 months
    if (daysSincePost <= 180) return 40;     // Active in last 6 months
    if (daysSincePost <= 365) return 20;     // Active in last year
    return 0;                                  // Inactive > 1 year
}

/**
 * Calculate engagement score
 * @param {Object} profile - Profile with engagement metrics
 * @returns {number} Score 0-100
 */
function calculateEngagementScore(profile) {
    const followers = profile.followers || 0;
    if (followers === 0) return 0;

    // Try to calculate engagement rate from available metrics
    const avgLikes = profile.avgLikes || profile.averageLikes || 0;
    const avgComments = profile.avgComments || profile.averageComments || 0;
    const avgViews = profile.avgViews || profile.averageViews || 0;

    // Engagement rate calculation
    let engagementRate = 0;

    if (avgViews > 0) {
        // For video platforms, use likes+comments / views
        engagementRate = ((avgLikes + avgComments) / avgViews) * 100;
    } else if (followers > 0) {
        // For Instagram-style, use likes+comments / followers
        engagementRate = ((avgLikes + avgComments) / followers) * 100;
    }

    // If no engagement data available, return neutral
    if (engagementRate === 0 && !avgLikes && !avgComments) {
        return 50;
    }

    // Score based on engagement rate
    if (engagementRate >= 10) return 100;    // Exceptional
    if (engagementRate >= 5) return 85;      // Very good
    if (engagementRate >= 3) return 70;      // Good
    if (engagementRate >= 1) return 50;      // Average
    if (engagementRate >= 0.5) return 30;    // Below average
    return 10;                                // Low engagement
}

/**
 * Apply quality filters to determine if profile should be excluded
 * @param {Object} profile - Profile to check
 * @param {Object} scoreResult - Output from calculateScore()
 * @returns {Object} Filter result with pass/fail and reason
 */
export function applyQualityFilters(profile, scoreResult) {
    const issues = [];

    // 1. Note if below recommended follower count (informational, not exclusion)
    // Removed hard exclusion - scoring handles this now

    // 2. Inactivity check
    const lastPost = profile.lastPostDate || profile.lastVideoDate || profile.publishedAt;
    if (lastPost) {
        const daysSincePost = Math.floor((Date.now() - new Date(lastPost).getTime()) / (1000 * 60 * 60 * 24));
        if (daysSincePost > 365) {
            issues.push('Inactive for over 1 year');
        }
    }

    // 3. Business/directory detection
    const title = (profile.title || '').toLowerCase();
    const description = (profile.description || '').toLowerCase();
    const combined = `${title} ${description}`;

    const businessPatterns = [
        'directory', 'listings', 'best of', 'top 10', 'aggregator',
        'news outlet', 'official page', 'business page', 'brand page',
        'restaurant', 'hotel', 'shop', 'store', 'company'
    ];

    for (const pattern of businessPatterns) {
        if (combined.includes(pattern)) {
            issues.push(`Appears to be a business/directory: "${pattern}"`);
            break;
        }
    }

    // 4. Empty description check (downrank but don't exclude)
    const hasDescription = (profile.description || '').trim().length > 10;

    return {
        pass: issues.length === 0,
        issues,
        hasDescription,
        downrank: issues.length > 0 ? 0.5 : (hasDescription ? 1 : 0.7)
    };
}

/**
 * Sort profiles by composite score
 * @param {Array} profiles - Array of profiles with scores
 * @returns {Array} Sorted profiles, highest score first
 */
export function sortByScore(profiles) {
    return profiles.sort((a, b) => b.rankingScore - a.rankingScore);
}

export default {
    calculateScore,
    applyQualityFilters,
    sortByScore,
    MIN_FOLLOWERS
};
