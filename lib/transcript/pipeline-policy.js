import { supabase } from '@/lib/supabase';
import { FEATURES, hasFeatureForTier, normalizeTier } from '@/lib/features';

export const TRANSCRIPT_FETCH_FAILED_MESSAGE = 'Failed to fetch transcript.';

// Add explicit user ids here when you want Whisper-first behavior regardless of tier.
const WHISPER_FIRST_USER_IDS = new Set([
]);

export async function getUserTier(userId) {
  if (!userId) return 'free';

  const { data, error } = await supabase
    .from('subscriptions')
    .select('tier')
    .eq('user_id', userId)
    .single();

  if (error || !data) return 'free';
  return normalizeTier(data.tier);
}

export async function getTranscriptPipelinePolicy(userId) {
  const tier = await getUserTier(userId);
  const whisperFirst =
    hasFeatureForTier(tier, FEATURES.WHISPER_FIRST_TRANSCRIPT) ||
    WHISPER_FIRST_USER_IDS.has(userId);

  return {
    tier,
    whisperFirst,
  };
}
