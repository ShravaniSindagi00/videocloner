export const CHAT_MODEL_CONFIG = {
  RESPONSE_STEP_CHARS: 500,
  MAX_RESPONSE_COST: 8,
  MAX_OUTPUT_TOKENS: 4096,
};

export const VIDEO_EVIDENCE_LIMITS = {
  COMPREHENSIVE_ANALYSIS_CHARS: 8000,
  VISUAL_SUMMARY_CHARS: 4000,
  AUDIO_SUMMARY_CHARS: 4000,
  SCENE_DETAILS_CHARS: 5000,
  TRANSCRIPT_CHARS: 8000,
  HOOK_ANALYSIS_CHARS: 1500,
  STRUCTURE_ANALYSIS_CHARS: 1500,
  STYLE_ANALYSIS_CHARS: 1500,
};

export const CHAT_RATE_LIMITS_BY_TIER = {
  free: { hourly: 20, daily: 80 },
  starter: { hourly: 60, daily: 240 },
  pro: { hourly: 90, daily: 360 },
  agency: { hourly: 120, daily: 600 },
  default: { hourly: 60, daily: 240 },
};

export function getChatRateLimitForTier(tier) {
  return CHAT_RATE_LIMITS_BY_TIER[tier] || CHAT_RATE_LIMITS_BY_TIER.default;
}
