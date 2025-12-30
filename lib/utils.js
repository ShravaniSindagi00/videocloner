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

  if (diffDays < 7) {
    return `${diffDays} days ago`;
  }
  if (diffDays < 30) {
    return `${Math.floor(diffDays / 7)} weeks ago`;
  }
  if (diffDays < 365) {
    return `${Math.floor(diffDays / 30)} months ago`;
  }
  return `${Math.floor(diffDays / 365)} years ago`;
}


export function extractVideoInfo(input) {
  if (!input) return null;
  const cleaned = input.trim();

  try {
    const url = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    // Instagram: /mkbhd/reel/DSa_t1gjxmn/ or /p/DSa_t1gjxmn/
    if (hostname.includes('instagram.com')) {
      const parts = pathname.split('/').filter(p => p.length > 0);

      // Case 1: /mkbhd/reel/ID
      if (parts.length >= 3 && (parts[1] === 'reel' || parts[1] === 'p')) {
        return { platform: 'instagram', handle: parts[0], id: parts[2] };
      }
      // Case 2: /reel/ID or /p/ID (handle implicit or missing in path)
      if (parts.length >= 2 && (parts[0] === 'reel' || parts[0] === 'p')) {
        return { platform: 'instagram', handle: null, id: parts[1] };
      }
      // Fallback: just handle extraction
      const handle = extractHandleFromUrl(cleaned);
      if (handle) return { platform: 'instagram', handle, id: null };
    }

    // TikTok: /@user/video/ID
    if (hostname.includes('tiktok.com')) {
      const parts = pathname.split('/').filter(p => p.length > 0);
      // parts: ['@user', 'video', 'ID']
      const handlePart = parts.find(p => p.startsWith('@'));
      const videoIndex = parts.indexOf('video');

      if (handlePart && videoIndex !== -1 && parts[videoIndex + 1]) {
        return { platform: 'tiktok', handle: handlePart.slice(1), id: parts[videoIndex + 1] };
      }

      const handle = extractHandleFromUrl(cleaned);
      if (handle) return { platform: 'tiktok', handle, id: null };
    }

    return null;
  } catch (e) {
    // Not a URL -> assume it's a handle
    return { platform: 'unknown', handle: cleaned, id: null };
  }
}

export function extractHandleFromUrl(input) {
  if (!input) return '';

  // Clean input
  let cleaned = input.trim();

  // If not a URL, assume it's already a handle (strip @ if present)
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://') && !cleaned.includes('www.')) {
    return cleaned.startsWith('@') ? cleaned.slice(1) : cleaned;
  }

  try {
    const url = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    // YouTube: youtube.com/@handle or youtube.com/channel/ID (not supported for handle extraction easily without API, but mostly it's @handle)
    // or youtube.com/c/handle
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      if (pathname.startsWith('/@')) {
        return pathname.slice(2); // Remove /@
      }
      // Handle /c/User or /user/User (legacy) - better to just take the last part if not /watch
      // But for now, let's focus on @handle which is standard.
      // If user pastes a video link, we arguably shouldn't support it as "Add Channel" input unless we resolve it.
      // Let's perform basic extraction for profiles.
    }

    // TikTok: tiktok.com/@handle
    if (hostname.includes('tiktok.com')) {
      const match = pathname.match(/@([^/?]+)/);
      if (match && match[1]) {
        return match[1];
      }
    }

    // Instagram: instagram.com/handle/
    if (hostname.includes('instagram.com')) {
      // Pathname usually starts with /handle/
      const parts = pathname.split('/').filter(p => p.length > 0);
      if (parts.length > 0) {
        // Check if it's not a special path like 'p', 'reels', etc. though user might paste those.
        // Simplest is usually the first segment
        if (['p', 'reel', 'reels', 'stories', 'explore'].includes(parts[0])) {
          // It's a post/reel link, identifying user is harder without API
          return '';
        }
        return parts[0];
      }
    }

    // Fallback: return strictly the last segment if it looks like a user? 
    // Or just return null to indicate failure to extract.
    // For safety, let's return the original input or empty if we confidently detected a platform but failed.

    return '';

    return cleaned; // Fallback to raw string
  } catch (e) {
    return cleaned;
  }
}

export function determineGenre(name, description) {
  const text = `${name || ''} ${description || ''}`.toLowerCase();

  const keywords = {
    'Tech': ['tech', 'gadget', 'review', 'unboxing', 'software', 'hardware', 'apple', 'samsung', 'pc', 'code', 'programming', 'developer', 'mkbhd', 'linus', 'verge'],
    'Food': ['food', 'cook', 'recipe', 'kitchen', 'eat', 'mukbang', 'chef', 'baking', 'cake', 'restaurant', 'taste'],
    'Gaming': ['game', 'gaming', 'play', 'stream', 'twitch', 'minecraft', 'fortnite', 'roblox', 'esports', 'nintendo', 'ps5', 'xbox'],
    'Beauty & Fashion': ['makeup', 'beauty', 'fashion', 'style', 'outfit', 'dress', 'grwm', 'skincare', 'hair'],
    'Lifestyle': ['vlog', 'daily', 'life', 'family', 'travel', 'house', 'home', 'routine', 'workout', 'fitness', 'gym'],
    'Educational': ['learn', 'tutorial', 'how to', 'science', 'math', 'history', 'explain', 'study', 'class'],
    'News & Politics': ['news', 'politics', 'world', 'update', 'breaking', 'report', 'cnn', 'bbc']
  };

  for (const [genre, words] of Object.entries(keywords)) {
    if (words.some(word => text.includes(word))) {
      return genre;
    }
  }

  return 'Other';
}
