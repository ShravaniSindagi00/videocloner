import { toast } from 'sonner';
import { apiUtil } from '@/lib/api/apiUtil';

export const TikTok = {
  // Original method — returns profile data from /api/tiktok/[username]
  // Used by: useAddChannel, discover page, competitor-analytics
  async fetchVideos(username) {
    try {
      return await apiUtil.get(`/api/tiktok/${username}`);
    } catch (error) {
      const msg = error.data?.error || 'Failed to fetch TikTok videos';
      toast.error(msg);
      return null;
    }
  },

  // NEW method — returns actual video list from /api/tiktok/videos
  // Used by: competitor-monitor for new video detection
  async fetchVideosList(username) {
    try {
      return await apiUtil.get('/api/tiktok/videos', { params: { handle: username } });
    } catch (error) {
      console.warn('Failed to fetch TikTok videos list, falling back to empty array');
      return [];
    }
  }
};
