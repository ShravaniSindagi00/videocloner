import { toast } from 'sonner';

export const YouTube = {
  async resolveChannel(query) {
    const res = await fetch(`/api/youtube/channel?q=${encodeURIComponent(query)}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to resolve channel';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  },

  async fetchVideos(channelId) {
    const res = await fetch(`/api/youtube/videos?channelId=${channelId}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to fetch videos';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  },

  async searchChannels(query, params = {}) {
    // params can include order: 'viewCount' | 'date' | 'relevance'
    const queryString = new URLSearchParams({ q: query, ...params }).toString();
    const res = await fetch(`/api/youtube/search?${queryString}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to search channels';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  },
  
  async isShort(videoId) {
    try {
      const res = await fetch(`/api/youtube/is-short?videoId=${videoId}`);
      if (!res.ok) return false;
      const data = await res.json();
      return data.isShort;
    } catch (e) {
      console.error('Error checking if video is short:', e);
      return false;
    }
  },

  async unifiedSearch(query, mode = 'direct') {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&mode=${mode}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to search';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  }
};

