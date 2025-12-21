export const Instagram = {
  async fetchVideos(username) {
    const res = await fetch(`/api/instagram/${username}`);
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to fetch Instagram videos');
    }
    return res.json();
  }
};

