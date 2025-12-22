export function formatNumber(num) {
  if (!num) return '0';
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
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

  } catch (e) {
    return cleaned; // Fallback to raw string
  }
}
