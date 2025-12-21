export const TikTok = {
  async fetchVideos(username) {
    const res = await fetch(`/api/tiktok/${username}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to fetch TikTok videos');
    }
    return res.json();
  }
};

