export async function getTranscript(videoId) {
  if (!videoId) return null;

  try {
    const response = await fetch(`/api/social/transcript`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        videoId,
        platform: "youtube",
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch transcript");
    }

    const data = await response.json();
    return data?.transcript || null;

  } catch (error) {
    console.error("getTranscript error:", error);
    return null;
  }
}
