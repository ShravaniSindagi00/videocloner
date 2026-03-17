export const FFMPEG_PATH = process.env.FFMPEG_PATH || 'ffmpeg';
export const FFPROBE_PATH = process.env.FFPROBE_PATH || 'ffprobe';

/**
 * Utility to get the paths and log them if necessary
 */
export function getMediaConfig() {
  return {
    ffmpeg: FFMPEG_PATH,
    ffprobe: FFPROBE_PATH,
  };
}
