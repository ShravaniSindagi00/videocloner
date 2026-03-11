export const FEATURES = {
  AI_VIDEO_ANALYSIS_PREVIEW: 'aiVideoAnalysisPreview',
  WHISPER_FIRST_TRANSCRIPT: 'whisperFirstTranscript',
};

export const FEATURE_ACCESS = {
  [FEATURES.AI_VIDEO_ANALYSIS_PREVIEW]: ['pro', 'agency'],
  [FEATURES.WHISPER_FIRST_TRANSCRIPT]: ['pro', 'agency'],
};

export function normalizeTier(tier) {
  return String(tier || 'free').toLowerCase();
}

export function getEnabledFeaturesForTier(tier) {
  const normalizedTier = normalizeTier(tier);

  return Object.entries(FEATURE_ACCESS)
    .filter(([, tiers]) => tiers.includes(normalizedTier))
    .map(([feature]) => feature);
}

export function hasFeatureForTier(tier, feature) {
  return getEnabledFeaturesForTier(tier).includes(feature);
}

export function hasFeature(userOrTier, feature) {
  const tier = typeof userOrTier === 'string'
    ? userOrTier
    : userOrTier?.tier;

  return hasFeatureForTier(tier, feature);
}
