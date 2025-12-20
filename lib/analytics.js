export const Analytics = {
  analyze(videos, viralThreshold = 3.0, viralMinViews = 2000) {
    if (!videos.length) return [];

    const views = videos.map(v => v.views).sort((a, b) => a - b);
    const median = views[Math.floor(views.length / 2)];

    return videos.map(v => {
      const multiplier = median > 0 ? (v.views / median).toFixed(1) : 0.0;
      const engagement = v.views > 0 ? ((v.likes + v.comments) / v.views) : 0;

      let outlier = null;
      if (v.views > median * viralThreshold && v.views >= viralMinViews) {
        outlier = 'viral';
      }

      return {
        ...v,
        stats: { median },
        metrics: { multiplier, engagement },
        outlier
      };
    });
  },

  getOutliersInsights(videos, channelFilter = null) {
    let filteredVideos = channelFilter 
      ? videos.filter(v => v.creatorId === channelFilter) 
      : videos;

    const viral = filteredVideos.filter(v => v.outlier === 'viral');
    if (!viral.length) return null;

    const now = new Date();

    // Seasonality Analysis
    const monthCounts = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    viral.forEach(v => {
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
    const viralWithVelocity = viral.map(v => {
      const daysOld = Math.max(1, Math.floor((now - new Date(v.publishedAt)) / (1000 * 60 * 60 * 24)));
      return { ...v, velocity: Math.round(v.views / daysOld) };
    }).sort((a, b) => b.velocity - a.velocity);

    const avgViralVelocity = Math.round(
      viralWithVelocity.reduce((sum, v) => sum + v.velocity, 0) / viralWithVelocity.length
    );

    const nonViral = filteredVideos.filter(v => v.outlier !== 'viral');
    const avgNormalVelocity = nonViral.length 
      ? Math.round(nonViral.reduce((sum, v) => {
          const daysOld = Math.max(1, Math.floor((now - new Date(v.publishedAt)) / (1000 * 60 * 60 * 24)));
          return sum + (v.views / daysOld);
        }, 0) / nonViral.length)
      : 0;

    // Time to Million Views
    const millionClub = viral.filter(v => v.views >= 1000000).map(v => {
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

    viral.forEach(v => {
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
    const avgMultiplier = (viral.reduce((sum, v) => 
      sum + parseFloat(v.metrics.multiplier), 0) / viral.length
    ).toFixed(1);

    const successRate = ((viral.length / filteredVideos.length) * 100).toFixed(1);
    const topGrower = viralWithVelocity[0];

    return {
      summary: {
        totalViral: viral.length,
        avgMultiplier,
        successRate,
        topGrower
      },
      seasonality: { data: seasonality, peak: peakMonth },
      velocity: {
        topVideos: viralWithVelocity.slice(0, 5),
        avgViral: avgViralVelocity,
        avgNormal: avgNormalVelocity,
        speedup: avgNormalVelocity > 0 ? (avgViralVelocity / avgNormalVelocity).toFixed(1) : 0
      },
      millionClub: {
        videos: millionClub,
        avgDays: avgDaysToMillion
      },
      publishingPatterns: { data: dayPatterns, best: bestDay },
      channelComparison
    };
  }
};

