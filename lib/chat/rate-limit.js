import { supabase } from '@/lib/supabase';
import { getChatRateLimitForTier } from '@/lib/tokens/chat-config';
import { normalizeTier } from '@/lib/features';

export function getChatRateLimitScope({ req, userId }) {
  if (userId) {
    return {
      scopeType: 'user',
      scopeKey: `user:${userId}`,
    };
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = realIp || forwardedFor?.split(',')[0]?.trim() || 'unknown';

  return {
    scopeType: 'ip',
    scopeKey: `ip:${ip}`,
  };
}

export async function consumeChatRateLimit({
  req,
  userId = null,
  chatId = null,
  requestId,
  tier = 'free',
}) {
  const normalizedTier = normalizeTier(tier);
  const limits = getChatRateLimitForTier(normalizedTier);
  const { scopeType, scopeKey } = getChatRateLimitScope({ req, userId });

  const { data, error } = await supabase.rpc('consume_chat_rate_limit', {
    p_scope_type: scopeType,
    p_scope_key: scopeKey,
    p_user_id: userId ? Number(userId) : null,
    p_request_id: requestId,
    p_chat_id: chatId,
    p_tier: normalizedTier,
    p_hourly_limit: limits.hourly,
    p_daily_limit: limits.daily,
  });

  if (error) throw error;

  return {
    ...(data || {}),
    scopeType,
    scopeKey,
    tier: normalizedTier,
    limits,
  };
}
