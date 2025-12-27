export const YouTube = {
  async resolveChannel(query) {
    const res = await fetch(`/api/youtube/channel?q=${encodeURIComponent(query)}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to resolve channel');
    }
    return res.json();
  },

  async fetchVideos(channelId) {
    const res = await fetch(`/api/youtube/videos?channelId=${channelId}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to fetch videos');
    }
    return res.json();
  },

  async searchChannels(query, params = {}) {
    // params can include order: 'viewCount' | 'date' | 'relevance'
    const queryString = new URLSearchParams({ q: query, ...params }).toString();
    const res = await fetch(`/api/youtube/search?${queryString}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to search channels');
    }
    return res.json();
  },

  async unifiedSearch(query, mode = 'direct') {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&mode=${mode}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to search');
    }
    return res.json();
  }
};

