import { toast } from 'sonner';
import { apiUtil } from '@/lib/api/apiUtil';

export const Instagram = {
  async fetchProfile(username) {
    try {
      return await apiUtil.get(`/api/instagram/${username}`);
    } catch (error) {
      const msg = error.data?.error || 'Failed to fetch Instagram profile';
      toast.error(msg);
      return null;
    }
  },

  async fetchVideos(username) {
    // New method to fetch actual videos
    try {
      return await apiUtil.get('/api/instagram/videos', { params: { handle: username } });
    } catch (error) {
      console.warn('Failed to fetch Instagram videos, falling back to empty array');
      return [];
    }
  }
};
