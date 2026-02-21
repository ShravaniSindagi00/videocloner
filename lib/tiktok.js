import { toast } from 'sonner';

export const TikTok = {
  // Original method — returns profile data from /api/tiktok/[username]
  // Used by: useAddChannel, discover page, competitor-analytics
  async fetchVideos(username) {
    const res = await fetch(`/api/tiktok/${username}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to fetch TikTok videos';
      toast.error(msg);
      return null;
    }
    return res.json();
  },

  // NEW method — returns actual video list from /api/tiktok/videos
  // Used by: competitor-monitor for new video detection
  async fetchVideosList(username) {
    const res = await fetch(`/api/tiktok/videos?handle=${username}`);
    if (!res.ok) {
      console.warn('Failed to fetch TikTok videos list, falling back to empty array');
      return [];
    }
    return res.json();
  }
};
