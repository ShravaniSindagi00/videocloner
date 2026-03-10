import { supabase } from '@/lib/supabase';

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
  return data.tier?.toLowerCase() || 'free';
}

export async function getTranscriptPipelinePolicy(userId) {
  const tier = await getUserTier(userId);
  const whisperFirst = tier === 'pro' || tier === 'agency' || WHISPER_FIRST_USER_IDS.has(userId);

  return {
    tier,
    whisperFirst,
  };
}
