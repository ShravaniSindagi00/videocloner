// ../lib/backendAnalytics.js

export function analyzeVideosForCreator(
  videos,
  subscriberCount = 0,
  viralThreshold = 3.0,
  viralMinViews = 2000
) {
  if (!Array.isArray(videos) || videos.length === 0) return [];

  // median views of this creator
  const viewsSorted = videos
    .map((v) => Number(v.views) || 0)
    .sort((a, b) => a - b);

  const median =
    viewsSorted.length > 0
      ? viewsSorted[Math.floor(viewsSorted.length / 2)]
      : 0;

  return videos.map((v) => {
    const views = Number(v.views) || 0;
    const likes = Number(v.likes) || 0;
    const comments = Number(v.comments) || 0;

    const multiplier = median > 0 ? Number((views / median).toFixed(1)) : 0.0;
    const subMultiplier =
      subscriberCount > 0 ? Number((views / subscriberCount).toFixed(1)) : 0.0;

    const engagement = views > 0 ? (likes + comments) / views : 0;
    const commentRate = views > 0 ? comments / views : 0;
    const likeRate = views > 0 ? likes / views : 0;

    const isViralByMedian =
      median > 0 && views > median * viralThreshold && views >= viralMinViews;

    const isViralBySubs =
      subscriberCount > 0 && views > subscriberCount * 3 && views >= viralMinViews;

    const isHighViews = isViralByMedian || isViralBySubs;

    const isBoostedThreshold =
      median > 0 && views > median * 2.0 && views >= viralMinViews;

    let outlier = null;
    const outlierFlags = [];

    const isEngagementBait = comments > likes || commentRate > 0.02;

    if (isEngagementBait && views >= viralMinViews) {
      outlier = 'engagement_bait';
      if (comments > likes) outlierFlags.push('high_comment_ratio');
      if (commentRate > 0.02) outlierFlags.push('excessive_comments');
    } else if (isBoostedThreshold && engagement < 0.01) {
      outlier = 'boosted';
      outlierFlags.push('low_engagement');
      if (likeRate < 0.005) outlierFlags.push('very_low_likes');
    } else if (isHighViews && engagement >= 0.01) {
      outlier = 'viral';
      if (engagement > 0.03) outlierFlags.push('high_engagement');
      if (isViralBySubs) outlierFlags.push('breakout_vs_subs');
      if (multiplier > 5) outlierFlags.push('extreme_multiplier');
    } else {
      outlier = 'normal';
    }

    return {
      ...v,
      analysis_data: {
        stats: { median, subCount: subscriberCount || 0 },
        metrics: {
          multiplier,
          subMultiplier,
          engagement,
          commentRate: Number(commentRate.toFixed(4)),
          likeRate: Number(likeRate.toFixed(4)),
        },
        outlier,
        outlierDetails: outlier
          ? {
              flags: outlierFlags,
              computedAt: new Date().toISOString(),
            }
          : null,
      },
    };
  });
}
