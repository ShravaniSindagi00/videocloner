import { supabase } from '@/lib/supabase';
import { CHAT_MODEL_CONFIG } from '@/lib/tokens/chat-config';
import { TOKEN_COSTS } from '@/lib/tokens/costs';

export function estimateChatReserveCost({ hasVideo = false, mayAnalyzeVideo = false } = {}) {
  return (
    TOKEN_COSTS.CHAT_BASE +
    TOKEN_COSTS.CHAT_CLASSIFIER_FLOOR +
    (hasVideo ? TOKEN_COSTS.CHAT_VIDEO_CONTEXT : 0) +
    (mayAnalyzeVideo ? TOKEN_COSTS.CHAT_FIRST_ANALYSIS : 0) +
    CHAT_MODEL_CONFIG.MAX_RESPONSE_COST
  );
}

export function calculateResponseCost(assistantResponse = '') {
  const responseLength = String(assistantResponse || '').trim().length;
  return Math.min(
    Math.max(Math.ceil(responseLength / CHAT_MODEL_CONFIG.RESPONSE_STEP_CHARS), 1),
    CHAT_MODEL_CONFIG.MAX_RESPONSE_COST
  );
}

export function buildChatCostBreakdown({
  hasVideo = false,
  didAnalyzeVideo = false,
  assistantResponse = '',
  shortCircuitReason = null,
} = {}) {
  const items = [
    { key: 'chat_turn', label: 'Chat turn', cost: TOKEN_COSTS.CHAT_BASE },
    { key: 'classification', label: 'Intent and safety checks', cost: TOKEN_COSTS.CHAT_CLASSIFIER_FLOOR },
  ];

  if (hasVideo) {
    items.push({ key: 'video_context', label: 'Video context lookup', cost: TOKEN_COSTS.CHAT_VIDEO_CONTEXT });
  }

  if (didAnalyzeVideo) {
    items.push({ key: 'video_analysis', label: 'Initial AI video analysis', cost: TOKEN_COSTS.CHAT_FIRST_ANALYSIS });
  }

  if (!shortCircuitReason) {
    items.push({
      key: 'response_generation',
      label: 'Response generation',
      cost: calculateResponseCost(assistantResponse),
    });
  }

  const total = items.reduce((sum, item) => sum + item.cost, 0);

  let explanation = `${total} credits used`;
  if (shortCircuitReason === 'unrelated') {
    explanation = `${total} credits used to check your message against the attached video and return a safe guardrail response.`;
  } else if (didAnalyzeVideo) {
    explanation = `${total} credits used, including the initial AI video analysis for this source video.`;
  } else if (hasVideo) {
    explanation = `${total} credits used to inspect the video context and generate this reply.`;
  }

  return {
    total,
    explanation,
    items,
    shortCircuitReason,
  };
}

export function calculateActualChatCost({
  hasVideo = false,
  didAnalyzeVideo = false,
  assistantResponse = '',
  shortCircuitReason = null,
} = {}) {
  return buildChatCostBreakdown({
    hasVideo,
    didAnalyzeVideo,
    assistantResponse,
    shortCircuitReason,
  }).total;
}

export async function reserveChatCredits({ userId, requestId, chatId = null, reservedCost, metadata = {} }) {
  const { data, error } = await supabase.rpc('reserve_chat_credits', {
    p_user_id: Number(userId),
    p_request_id: requestId,
    p_reserved_cost: reservedCost,
    p_chat_id: chatId,
    p_metadata: metadata,
  });

  if (error) throw error;
  return data;
}

export async function settleChatCredits({ userId, requestId, actualCost, metadata = {} }) {
  const { data, error } = await supabase.rpc('settle_chat_credits', {
    p_user_id: Number(userId),
    p_request_id: requestId,
    p_actual_cost: actualCost,
    p_metadata: metadata,
  });

  if (error) throw error;
  return data;
}

export async function refundChatCredits({ userId, requestId, reason, metadata = {} }) {
  const { data, error } = await supabase.rpc('refund_chat_credits', {
    p_user_id: Number(userId),
    p_request_id: requestId,
    p_reason: reason,
    p_metadata: metadata,
  });

  if (error) throw error;
  return data;
}
