import { apiUtil } from '@/lib/api/apiUtil';

export async function getTranscript(videoId) {
  if (!videoId) return null;

  try {
    const data = await apiUtil.post('/api/social/transcript', {
      videoId,
      platform: "youtube",
    }, {
      cache: "no-store",
    });

    return data?.transcript || null;

  } catch (error) {
    console.error("getTranscript error:", error);
    return null;
  }
}
