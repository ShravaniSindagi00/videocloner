import { toast } from 'sonner';

export const Instagram = {
  async fetchProfile(username) {
    const res = await fetch(`/api/instagram/${username}`);
    if (!res.ok) {
      const error = await res.json();
      const msg = error.error || 'Failed to fetch Instagram profile';
      toast.error(msg);
      throw new Error(msg);
    }
    return res.json();
  },

  async fetchVideos(username) {
    // New method to fetch actual videos
    const res = await fetch(`/api/instagram/videos?handle=${username}`);
    if (!res.ok) {
        console.warn('Failed to fetch Instagram videos, falling back to empty array');
        return [];
    }
    return res.json();
  }
};

