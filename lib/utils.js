export function formatNumber(num) {
  return Intl.NumberFormat('en', { notation: 'compact' }).format(num);
}

export function formatDate(publishedAt) {
  const daysAgo = Math.floor((new Date() - new Date(publishedAt)) / (1000 * 60 * 60 * 24));
  if (daysAgo > 365) return `${Math.floor(daysAgo / 365)}y ago`;
  if (daysAgo > 30) return `${Math.floor(daysAgo / 30)}mo ago`;
  return `${daysAgo}d ago`;
}

