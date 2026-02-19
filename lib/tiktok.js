import { toast } from 'sonner';

export const TikTok = {
  async fetchVideos(username) {
    const res = await fetch(`/api/tiktok/${username}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to fetch TikTok videos';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  }
};

