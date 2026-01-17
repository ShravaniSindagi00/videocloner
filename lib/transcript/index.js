import { generateTranscript } from "./transcribe";

export async function getTranscriptFromInput(input) {
console.log({input})

  if (!input) return null;

  const youtubeId = extractYoutubeId(input);
  if (youtubeId) {
    return await generateTranscript({
      url: input,
      platform: "youtube",
      videoId: youtubeId,
    });
  }

  const instagramUrl = extractInstagramUrl(input);
  if (instagramUrl) {
    return await generateTranscript({
      platform: "instagram",
      url: instagramUrl,
    });
  }

  const tiktokUrl = extractTikTokUrl(input);
  if (tiktokUrl) {
    return await generateTranscript({
      platform: "tiktok",
      url: tiktokUrl,
    });
  }

  return null;
}

/* ================= HELPERS ================= */

function extractYoutubeId(text) {
  const match = text.match(
    /(?:youtube\.com\/.*v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || null;
}

function extractInstagramUrl(text) {
  const match = text.match(/https?:\/\/(?:www\.)?instagram\.com\/(?:[^\/]+\/)?reel\/([A-Za-z0-9_-]+)/);
  return match?.[0] || null;
}

function extractTikTokUrl(text) {
  const match = text.match(/https?:\/\/www\.tiktok\.com\/\S+/);
  return match?.[0] || null;
}
