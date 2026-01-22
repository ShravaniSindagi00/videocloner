export const Analytics = {
  analyze(videos, viralThreshold = 3.0, viralMinViews = 2000, creators = []) {
    if (!videos.length) return [];

    // 1. Map creators for sub-count lookups
    const creatorMap = creators.reduce((acc, c) => {
      acc[c.id] = c;
      return acc;
    }, {});

    // 2. Group videos by creator for per-channel median calculation
    const videosByCreator = videos.reduce((acc, v) => {
      if (!acc[v.creatorId]) acc[v.creatorId] = [];
      acc[v.creatorId].push(v);
      return acc;
    }, {});

    // 3. Pre-calculate medians for each creator
    const creatorMedians = {};
    Object.keys(videosByCreator).forEach(cid => {
      const views = videosByCreator[cid].map(v => v.views).sort((a, b) => a - b);
      creatorMedians[cid] = views[Math.floor(views.length / 2)];
    });

    return videos.map(v => {
      const creator = creatorMap[v.creatorId];
      const median = creatorMedians[v.creatorId] || 0;

      // Multiplier vs Channel Median (Primary Outlier Metric)
      const multiplier = median > 0 ? (v.views / median).toFixed(1) : 0.0;

      // Multiplier vs Subscribers (Breakout Metric)
      const subCount = creator?.subscriberCount || 0;
      const subMultiplier = subCount > 0 ? (v.views / subCount).toFixed(1) : 0.0;

      // Engagement metrics
      const engagement = v.views > 0 ? ((v.likes + v.comments) / v.views) : 0;
      const commentRate = v.views > 0 ? (v.comments / v.views) : 0;
      const likeRate = v.views > 0 ? (v.likes / v.views) : 0;

      // Classification logic
      let outlier = null;
      let outlierFlags = [];

      const isViralByMedian = v.views > median * viralThreshold && v.views >= viralMinViews;
      const isViralBySubs = subCount > 0 && v.views > subCount * 3 && v.views >= viralMinViews;
      const isHighViews = isViralByMedian || isViralBySubs;
      
      // Boosted threshold is lower (2x median)
      const isBoostedThreshold = v.views > median * 2.0 && v.views >= viralMinViews;

      // 1. Check for Engagement Bait (priority check)
      const isEngagementBait = (v.comments > v.likes) || (commentRate > 0.02);
      
      if (isEngagementBait && v.views >= viralMinViews) {
        outlier = 'engagement_bait';
        if (v.comments > v.likes) outlierFlags.push('high_comment_ratio');
        if (commentRate > 0.02) outlierFlags.push('excessive_comments');
      }
      // 2. Check for Boosted/Paid (low engagement at moderate-high views)
      else if (isBoostedThreshold && engagement < 0.01) {
        outlier = 'boosted';
        outlierFlags.push('low_engagement');
        if (likeRate < 0.005) outlierFlags.push('very_low_likes');
      }
      // 3. Organic Viral (high views + healthy engagement)
      else if (isHighViews && engagement >= 0.01) {
        outlier = 'viral';
        if (engagement > 0.03) outlierFlags.push('high_engagement');
        if (isViralBySubs) outlierFlags.push('breakout_vs_subs');
        if (parseFloat(multiplier) > 5) outlierFlags.push('extreme_multiplier');
      }
      // 4. Normal (everything else)
      else {
        outlier = 'normal'; // All videos that don't match other categories
      }

      return {
        ...v,
        stats: { median, subCount },
        metrics: {
          multiplier,
          subMultiplier,
          engagement,
          commentRate: commentRate.toFixed(4),
          likeRate: likeRate.toFixed(4)
        },
        outlier,
        outlierDetails: outlier ? {
          flags: outlierFlags,
          computedAt: new Date().toISOString()
        } : null
      };
    });
  },

  getOutliersInsights(videos, channelFilter = null) {
    let filteredVideos = channelFilter
      ? videos.filter(v => v.creatorId === channelFilter)
      : videos;

    // Analyze the provided videos (can be any outlier type)
    const outliers = filteredVideos;
    if (!outliers.length) return null;

    const now = new Date();

    // Seasonality Analysis
    const monthCounts = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    outliers.forEach(v => {
      const month = new Date(v.publishedAt).getMonth();
      monthCounts[month] = (monthCounts[month] || 0) + 1;
    });

    const seasonality = monthNames.map((name, i) => ({
      month: name,
      count: monthCounts[i] || 0
    }));

    const peakMonth = seasonality.reduce((max, curr) =>
      curr.count > max.count ? curr : max
    );

    // Growth Velocity
    const outliersWithVelocity = outliers.map(v => {
      const daysOld = Math.max(1, Math.floor((now - new Date(v.publishedAt)) / (1000 * 60 * 60 * 24)));
      return { ...v, velocity: Math.round(v.views / daysOld) };
    }).sort((a, b) => b.velocity - a.velocity);

    const avgOutlierVelocity = Math.round(
      outliersWithVelocity.reduce((sum, v) => sum + v.velocity, 0) / outliersWithVelocity.length
    );

    const nonOutliers = filteredVideos.filter(v => !v.outlier || v.outlier === 'normal');
    const avgNormalVelocity = nonOutliers.length
      ? Math.round(nonOutliers.reduce((sum, v) => {
        const daysOld = Math.max(1, Math.floor((now - new Date(v.publishedAt)) / (1000 * 60 * 60 * 24)));
        return sum + (v.views / daysOld);
      }, 0) / nonOutliers.length)
      : 0;

    // Time to Million Views
    const millionClub = outliers.filter(v => v.views >= 1000000).map(v => {
      const daysOld = Math.floor((now - new Date(v.publishedAt)) / (1000 * 60 * 60 * 24));
      const daysToMillion = Math.round((1000000 * daysOld) / v.views);
      return { ...v, daysToMillion, daysOld };
    }).sort((a, b) => a.daysToMillion - b.daysToMillion);

    const avgDaysToMillion = millionClub.length
      ? Math.round(millionClub.reduce((sum, v) => sum + v.daysToMillion, 0) / millionClub.length)
      : null;

    // Publishing Day Patterns
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayCounts = {};

    outliers.forEach(v => {
      const day = new Date(v.publishedAt).getDay();
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });

    const dayPatterns = dayNames.map((name, i) => ({
      day: name,
      count: dayCounts[i] || 0
    }));

    const bestDay = dayPatterns.reduce((max, curr) =>
      curr.count > max.count ? curr : max
    );

    // Channel Performance
    const channelStats = {};
    filteredVideos.forEach(v => {
      if (!channelStats[v.creatorId]) {
        channelStats[v.creatorId] = {
          name: v.channelTitle,
          total: 0,
          viral: 0,
          totalViews: 0,
          viralViews: 0
        };
      }
      channelStats[v.creatorId].total++;
      channelStats[v.creatorId].totalViews += v.views;
      if (v.outlier === 'viral') {
        channelStats[v.creatorId].viral++;
        channelStats[v.creatorId].viralViews += v.views;
      }
    });

    const channelComparison = Object.values(channelStats).map(c => ({
      ...c,
      successRate: c.total > 0 ? ((c.viral / c.total) * 100).toFixed(1) : 0,
      avgViralViews: c.viral > 0 ? Math.round(c.viralViews / c.viral) : 0
    })).sort((a, b) => parseFloat(b.successRate) - parseFloat(a.successRate));

    // Summary Stats
    const avgMultiplier = (outliers.reduce((sum, v) =>
      sum + parseFloat(v.metrics.multiplier), 0) / outliers.length
    ).toFixed(1);

    const successRate = ((outliers.length / filteredVideos.length) * 100).toFixed(1);
    const topGrower = outliersWithVelocity[0];

    return {
      summary: {
        totalViral: outliers.length,
        avgMultiplier,
        successRate,
        topGrower
      },
      seasonality: { data: seasonality, peak: peakMonth },
      velocity: {
        topVideos: outliersWithVelocity.slice(0, 5),
        avgViral: avgOutlierVelocity,
        avgNormal: avgNormalVelocity,
        speedup: avgNormalVelocity > 0 ? (avgOutlierVelocity / avgNormalVelocity).toFixed(1) : 0
      },
      millionClub: {
        videos: millionClub,
        avgDays: avgDaysToMillion
      },
      publishingPatterns: { data: dayPatterns, best: bestDay },
      channelComparison
    };
  },

  /**
   * Extract topic clusters from viral videos
   */
  getTopicClusters(videos) {
    // Only organic viral videos for clean patterns
    const viral = videos.filter(v => v.outlier === 'viral');
    if (!viral.length) return [];

    const stopWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because', 'until', 'while', 'this', 'that', 'these', 'those', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'it', 'its', 'they', 'them', 'their'];

    // Extract keywords from all viral video titles
    const keywordMap = {};

    viral.forEach(v => {
      const words = v.title.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 3 && !stopWords.includes(w));

      words.forEach(word => {
        if (!keywordMap[word]) {
          keywordMap[word] = { count: 0, videos: [], totalViews: 0 };
        }
        keywordMap[word].count++;
        keywordMap[word].videos.push(v.id);
        keywordMap[word].totalViews += v.views || 0;
      });
    });

    // Get top keywords (appearing in 2+ videos)
    const clusters = Object.entries(keywordMap)
      .filter(([_, data]) => data.count >= 2)
      .map(([keyword, data]) => {
        // Calculate success rate for this topic
        const topicVideos = videos.filter(v =>
          v.title.toLowerCase().includes(keyword)
        );
        const topicViral = topicVideos.filter(v => v.outlier === 'viral');
        const successRate = topicVideos.length > 0
          ? ((topicViral.length / topicVideos.length) * 100).toFixed(1)
          : 0;

        return {
          topic: keyword.charAt(0).toUpperCase() + keyword.slice(1),
          viralCount: data.count,
          totalVideos: topicVideos.length,
          successRate: parseFloat(successRate),
          avgViews: Math.round(data.totalViews / data.count),
          icon: getTopicIcon(keyword)
        };
      })
      .sort((a, b) => b.successRate - a.successRate)
      .slice(0, 8); // Top 8 topics

    return clusters;
  },

  /**
   * Extract common patterns from viral videos (organic only)
   */
  getViralPatterns(videos) {
    // Only organic viral videos for clean patterns
    const viral = videos.filter(v => v.outlier === 'viral');
    if (!viral.length) return null;

    // Title length analysis
    const titleLengths = viral.map(v => v.title.split(/\s+/).length);
    const avgTitleLength = Math.round(titleLengths.reduce((a, b) => a + b, 0) / titleLengths.length);

    // Question vs Statement
    const questions = viral.filter(v => v.title.includes('?')).length;
    const questionRate = ((questions / viral.length) * 100).toFixed(0);

    // Numbers in title
    const hasNumbers = viral.filter(v => /\d/.test(v.title)).length;
    const numberRate = ((hasNumbers / viral.length) * 100).toFixed(0);

    // How-to format
    const howTo = viral.filter(v => /how\s+to/i.test(v.title)).length;
    const howToRate = ((howTo / viral.length) * 100).toFixed(0);

    // Common first words
    const firstWords = {};
    viral.forEach(v => {
      const first = v.title.split(/\s+/)[0].toLowerCase();
      firstWords[first] = (firstWords[first] || 0) + 1;
    });
    const topFirstWords = Object.entries(firstWords)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word, count]) => ({ word, count }));

    // Publishing patterns
    const hourCounts = {};
    const dayCounts = { weekday: 0, weekend: 0 };

    viral.forEach(v => {
      if (v.publishedAt) {
        const date = new Date(v.publishedAt);
        const hour = date.getHours();
        const day = date.getDay();

        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        if (day === 0 || day === 6) dayCounts.weekend++;
        else dayCounts.weekday++;
      }
    });

    const peakHour = Object.entries(hourCounts)
      .sort((a, b) => b[1] - a[1])[0];

    const weekendRate = viral.length > 0
      ? ((dayCounts.weekend / viral.length) * 100).toFixed(0)
      : 0;

    return {
      titlePatterns: {
        avgLength: avgTitleLength,
        questionRate: parseInt(questionRate),
        numberRate: parseInt(numberRate),
        howToRate: parseInt(howToRate),
        topFirstWords
      },
      timingPatterns: {
        peakHour: peakHour ? parseInt(peakHour[0]) : null,
        weekendRate: parseInt(weekendRate)
      },
      recommendations: generateRecommendations({
        avgTitleLength,
        questionRate,
        numberRate,
        peakHour: peakHour ? parseInt(peakHour[0]) : null,
        weekendRate
      })
    };
  },

  /**
   * Get patterns grouped by outlier type
   * Returns separate pattern analysis for viral, boosted, and engagement_bait
   */
  getPatternsByType(videos) {
    const types = ['viral', 'boosted', 'engagement_bait'];
    const patternsByType = {};

    types.forEach(type => {
      const filtered = videos.filter(v => v.outlier === type);
      if (filtered.length === 0) {
        patternsByType[type] = null;
        return;
      }

      // Calculate patterns for this type
      const titleLengths = filtered.map(v => v.title.split(/\s+/).length);
      const avgTitleLength = Math.round(titleLengths.reduce((a, b) => a + b, 0) / titleLengths.length);

      const questions = filtered.filter(v => v.title.includes('?')).length;
      const questionRate = ((questions / filtered.length) * 100).toFixed(0);

      const hasNumbers = filtered.filter(v => /\d/.test(v.title)).length;
      const numberRate = ((hasNumbers / filtered.length) * 100).toFixed(0);

      const howTo = filtered.filter(v => /how\s+to/i.test(v.title)).length;
      const howToRate = ((howTo / filtered.length) * 100).toFixed(0);

      // Common first words
      const firstWords = {};
      filtered.forEach(v => {
        const first = v.title.split(/\s+/)[0].toLowerCase();
        firstWords[first] = (firstWords[first] || 0) + 1;
      });
      const topFirstWords = Object.entries(firstWords)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word, count]) => ({ word, count }));

      // Publishing patterns
      const hourCounts = {};
      const dayCounts = { weekday: 0, weekend: 0 };

      filtered.forEach(v => {
        if (v.publishedAt) {
          const date = new Date(v.publishedAt);
          const hour = date.getHours();
          const day = date.getDay();

          hourCounts[hour] = (hourCounts[hour] || 0) + 1;
          if (day === 0 || day === 6) dayCounts.weekend++;
          else dayCounts.weekday++;
        }
      });

      const peakHour = Object.entries(hourCounts)
        .sort((a, b) => b[1] - a[1])[0];

      const weekendRate = filtered.length > 0
        ? ((dayCounts.weekend / filtered.length) * 100).toFixed(0)
        : 0;

      patternsByType[type] = {
        count: filtered.length,
        titlePatterns: {
          avgLength: avgTitleLength,
          questionRate: parseInt(questionRate),
          numberRate: parseInt(numberRate),
          howToRate: parseInt(howToRate),
          topFirstWords
        },
        timingPatterns: {
          peakHour: peakHour ? parseInt(peakHour[0]) : null,
          weekendRate: parseInt(weekendRate)
        }
      };
    });

    return patternsByType;
  }
};

// Helper function to get topic icon
function getTopicIcon(keyword) {
  const iconMap = {
    'ai': 'fa-robot',
    'tutorial': 'fa-graduation-cap',
    'review': 'fa-star',
    'react': 'fa-code',
    'javascript': 'fa-js',
    'python': 'fa-python',
    'tips': 'fa-lightbulb',
    'best': 'fa-trophy',
    'how': 'fa-question-circle',
    'money': 'fa-dollar-sign',
    'free': 'fa-gift',
    'new': 'fa-sparkles',
    'top': 'fa-ranking-star',
    'secret': 'fa-key',
    'game': 'fa-gamepad',
    'music': 'fa-music',
    'food': 'fa-utensils',
    'travel': 'fa-plane',
    'fitness': 'fa-dumbbell',
    'beauty': 'fa-spa'
  };

  return iconMap[keyword.toLowerCase()] || 'fa-tag';
}

// Helper function to generate recommendations
function generateRecommendations({ avgTitleLength, questionRate, numberRate, peakHour, weekendRate }) {
  const recommendations = [];

  if (avgTitleLength < 6) {
    recommendations.push('Your viral titles are short. Consider adding 1-2 more descriptive words.');
  } else if (avgTitleLength > 12) {
    recommendations.push('Your viral titles tend to be long. Try more concise hooks.');
  } else {
    recommendations.push(`${avgTitleLength}-word titles work best for you. Keep using this length.`);
  }

  if (parseInt(questionRate) > 30) {
    recommendations.push('Questions in titles are working well. Keep asking engaging questions.');
  }

  if (parseInt(numberRate) > 40) {
    recommendations.push('Listicles with numbers perform strongly. Continue this format.');
  } else {
    recommendations.push('Try adding numbers to your titles (e.g., "5 Ways..." or "Top 10...").');
  }

  if (peakHour !== null) {
    const formattedHour = peakHour > 12 ? `${peakHour - 12} PM` : `${peakHour} AM`;
    recommendations.push(`Your viral content peaks at ${formattedHour}. Schedule around this time.`);
  }

  if (parseInt(weekendRate) > 50) {
    recommendations.push('Weekend posts are performing well. Prioritize Saturday/Sunday uploads.');
  }

  return recommendations.slice(0, 4);
}

/**
 * Get patterns grouped by outlier type
 * Returns separate pattern analysis for viral, boosted, and engagement_bait
 */
export function getPatternsByType(videos) {
  const types = ['viral', 'boosted', 'engagement_bait'];
  const patterns = {};

  types.forEach(type => {
    const filtered = videos.filter(v => v.outlier === type);
    if (filtered.length === 0) {
      patterns[type] = null;
      return;
    }

    patterns[type] = Analytics.getViralPatterns(
      filtered.map(v => ({ ...v, outlier: 'viral' })) // Temporarily mark as viral for pattern analysis
    );
  });

  return patterns;
}

// Attach to Analytics object
Analytics.getPatternsByType = getPatternsByType;

