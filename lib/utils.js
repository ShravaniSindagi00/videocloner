import util from 'util';

// ✅ Detect browser
const isBrowser = typeof window !== 'undefined';

export function formatNumber(num) {
  if (!num) return '0';

  const number = Number(num);

  if (number >= 1000000) {
    return (number / 1000000).toFixed(1) + 'M';
  } else if (number >= 1000) {
    return (number / 1000).toFixed(1) + 'K';
  }

  return number.toString();
}

export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

export function extractVideoInfo(input) {
  if (!input) return null;

  const urlMatch = input.match(/(https?:\/\/[^\s]+)/);
  const cleaned = urlMatch ? urlMatch[0] : input.trim();

  try {
    const url = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      const v = url.searchParams.get('v');
      if (v) return { platform: 'youtube', id: v };

      if (pathname.includes('/shorts/')) {
        const parts = pathname.split('/shorts/');
        if (parts[1]) {
          const id = parts[1].split(/[\/\?#\s]/)[0];
          return { platform: 'youtube', id };
        }
      }

      if (hostname.includes('youtu.be')) {
        const id = pathname.slice(1).split(/[\/\?#\s]/)[0];
        if (id) return { platform: 'youtube', id };
      }
    }

    if (hostname.includes('instagram.com')) {
      const parts = pathname.split('/').filter(p => p.length > 0);

      if (parts.length >= 3 && (parts[1] === 'reel' || parts[1] === 'p')) {
        return { platform: 'instagram', handle: parts[0], id: parts[2] };
      }
      if (parts.length >= 2 && (parts[0] === 'reel' || parts[0] === 'p')) {
        return { platform: 'instagram', handle: null, id: parts[1] };
      }

      const handle = extractHandleFromUrl(cleaned);
      if (handle) return { platform: 'instagram', handle, id: null };
    }

    if (hostname.includes('tiktok.com')) {
      const parts = pathname.split('/').filter(p => p.length > 0);
      const handlePart = parts.find(p => p.startsWith('@'));
      const videoIndex = parts.indexOf('video');

      if (handlePart && videoIndex !== -1 && parts[videoIndex + 1]) {
        return {
          platform: 'tiktok',
          handle: handlePart.slice(1),
          id: parts[videoIndex + 1].split(/[?#]/)[0],
        };
      }

      const handle = extractHandleFromUrl(cleaned);
      if (handle) return { platform: 'tiktok', handle, id: null };
    }

    return null;
  } catch (e) {
    return { platform: 'unknown', handle: cleaned, id: null };
  }
}

export function extractHandleFromUrl(input) {
  if (!input) return '';
  let cleaned = input.trim();

  // If not a URL, assume it's already a handle (strip @ if present)
  // Check for common URL characters to decide if it's a URL
  // Simple heuristic: has dot and (http or www or com)
  const isUrl = (cleaned.includes('.') && (cleaned.includes('/') || cleaned.includes('www'))) || cleaned.startsWith('http');

  if (!isUrl) {
    return cleaned.startsWith('@') ? cleaned.slice(1) : cleaned;
  }

  try {
    // Add protocol if missing for URL parsing
    const urlStr = cleaned.startsWith('http') ? cleaned : `https://${cleaned}`;
    const url = new URL(urlStr);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    /* YouTube */
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      if (pathname.startsWith('/@')) {
         // pathname is /@handle or /@handle/videos
         const part = pathname.split('/').find(p => p.startsWith('@'));
         return part ? part.slice(1) : '';
      }
      if (pathname.startsWith('/channel/')) {
        return pathname.split('/')[2];
      }
      if (pathname.startsWith('/c/')) {
        return pathname.split('/')[2];
      }
      if (pathname.startsWith('/user/')) {
        return pathname.split('/')[2];
      }
    }

    /* TikTok */
    if (hostname.includes('tiktok.com')) {
      // Path usually starts with /@handle
      const parts = pathname.split('/');
      const handlePart = parts.find(p => p.startsWith('@'));
      if (handlePart) {
        return handlePart.slice(1);
      }
    }

    /* Instagram */
    if (hostname.includes('instagram.com')) {
        const parts = pathname.split('/').filter(p => p.length > 0);
        // Avoid 'p', 'reel', etc.
        const ignore = ['p', 'reel', 'reels', 'stories', 'explore', 'direct'];
        if (parts.length > 0 && !ignore.includes(parts[0])) {
            return parts[0];
        }
    }

    return '';
  } catch (e) {
    return '';
  }
}

export function determineGenre(name, description) {
  const text = `${name || ''} ${description || ''}`.toLowerCase();

  const keywords = {
    Tech: ['tech', 'gadget', 'review', 'unboxing', 'software', 'hardware', 'apple', 'samsung', 'pc', 'code', 'programming', 'developer', 'mkbhd', 'linus', 'verge'],
    Food: ['food', 'cook', 'recipe', 'kitchen', 'eat', 'mukbang', 'chef', 'baking', 'cake', 'restaurant', 'taste'],
    Gaming: ['game', 'gaming', 'play', 'stream', 'twitch', 'minecraft', 'fortnite', 'roblox', 'esports', 'nintendo', 'ps5', 'xbox'],
    'Beauty & Fashion': ['makeup', 'beauty', 'fashion', 'style', 'outfit', 'dress', 'grwm', 'skincare', 'hair'],
    Lifestyle: ['vlog', 'daily', 'life', 'family', 'travel', 'house', 'home', 'routine', 'workout', 'fitness', 'gym'],
    Educational: ['learn', 'tutorial', 'how to', 'science', 'math', 'history', 'explain', 'study', 'class'],
    'News & Politics': ['news', 'politics', 'world', 'update', 'breaking', 'report', 'cnn', 'bbc'],
  };

  for (const [genre, words] of Object.entries(keywords)) {
    if (words.some(word => text.includes(word))) return genre;
  }

  return 'Other';
}

/**
 * ✅ Server-safe yt-dlp duration fetch
 * - Works only on server/runtime
 * - On client: returns null (no crash)
 */
export async function getVideoDuration(url) {
  try {
    if (!url) return null;

    // ✅ Prevent client bundle crash
    if (isBrowser) return null;

    // ✅ Dynamic import ONLY on server
    const { exec } = await import('child_process');
    const execPromise = util.promisify(exec);

    const { stdout } = await execPromise(
      `yt-dlp --print duration --cookies cookies.txt "${url}"`
    );

    const duration = parseInt(stdout.trim());
    return Number.isFinite(duration) ? duration : null;
  } catch (error) {
    console.error('[utils] Error fetching duration:', error);
    return null;
  }
}

/**
 * Cleans @ prefix from handle/username
 * Used to ensure consistent handle storage and display
 * @param {string} handle - Handle that may or may not have @ prefix
 * @returns {string} Handle without @ prefix
 */
export function cleanHandle(handle) {
  if (!handle) return '';
  return handle.replace(/^@+/, ''); // Remove one or more @ at start
}
