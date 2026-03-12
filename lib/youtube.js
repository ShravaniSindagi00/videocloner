import { toast } from 'sonner';
import { apiUtil } from '@/lib/api/apiUtil';

export const YouTube = {
  async resolveChannel(query) {
    try {
      return await apiUtil.get('/api/youtube/channel', { params: { q: query } });
    } catch (error) {
      const msg = error.data?.error || 'Failed to resolve channel';
      toast.error(msg);
      return null;
    }
  },

  async fetchVideos(channelId) {
    try {
      return await apiUtil.get('/api/youtube/videos', { params: { channelId } });
    } catch (error) {
      const msg = error.data?.error || 'Failed to fetch videos';
      toast.error(msg);
      return null;
    }
  },

  async searchChannels(query, params = {}) {
    // params can include order: 'viewCount' | 'date' | 'relevance'
    try {
      return await apiUtil.get('/api/youtube/search', { params: { q: query, ...params } });
    } catch (error) {
      const msg = error.data?.error || 'Failed to search channels';
      toast.error(msg);
      return null;
    }
  },
  
  async isShort(videoId) {
    try {
      const data = await apiUtil.get('/api/youtube/is-short', { params: { videoId } });
      return data.isShort;
    } catch (e) {
      console.error('Error checking if video is short:', e);
      return false;
    }
  },

  async unifiedSearch(query, mode = 'direct') {
    try {
      return await apiUtil.get('/api/search', { params: { q: query, mode } });
    } catch (error) {
      const msg = error.data?.error || 'Failed to search';
      toast.error(msg);
      return null;
    }
  }
};

