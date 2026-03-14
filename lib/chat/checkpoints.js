import { supabase } from '@/lib/supabase';

export const CHAT_CONTEXT_WINDOW = 16;
export const CHAT_PAGE_SIZE = 30;
const CHAT_RAW_RETAIN_COUNT = 20;
const CHAT_CHECKPOINT_TRIGGER_MESSAGES = 48;
const CHAT_CHECKPOINT_MIN_MESSAGES = 12;
const CHAT_CHECKPOINT_BATCH_SIZE = 80;

const CHAT_SUMMARY_PROMPT = `
You are compressing a long AI chat into durable memory.

Write a concise summary that preserves:
- the user's main goal
- decisions already made
- important factual context from the conversation
- open questions or unresolved constraints

Do not include filler.
Use short bullet points.
Keep it under 220 words.
`;

function isSchemaMissingError(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || '').toLowerCase();

  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST204' ||
    message.includes('could not find the table') ||
    message.includes('column') && message.includes('does not exist')
  );
}

function normalizeMessages(rows = []) {
  return rows
    .filter((row) => row?.role && typeof row?.content === 'string')
    .map((row) => ({
      id: row.id,
      role: row.role,
      content: row.content,
      created_at: row.created_at,
      requestId: row.request_id || null,
    }));
}

export async function createChatRecord({ userId, title, type, videoUrl }) {
  const basePayload = {
    user_id: userId,
    title,
    type,
    video_url: videoUrl || null,
    updated_at: new Date().toISOString(),
  };

  const metadataPayload = {
    ...basePayload,
    message_count: 0,
    last_message_at: null,
    last_message_preview: null,
    active_summary: null,
  };

  const attempt = await supabase
    .from('chats')
    .insert(metadataPayload)
    .select()
    .single();

  if (!attempt.error) return attempt;
  if (!isSchemaMissingError(attempt.error)) return attempt;

  return supabase
    .from('chats')
    .insert(basePayload)
    .select()
    .single();
}

export async function persistChatMessage(chatId, role, content, options = {}) {
  if (!chatId || !role || !content) return;

  const payload = {
    chat_id: chatId,
    role,
    content,
  };

  if (options.requestId) {
    payload.request_id = options.requestId;
  }

  const insertResult = await supabase.from('chat_messages').insert(payload);
  if (!insertResult.error) return;
  if (!isSchemaMissingError(insertResult.error) || !options.requestId) {
    throw insertResult.error;
  }

  await supabase.from('chat_messages').insert({
    chat_id: chatId,
    role,
    content,
  });
}

export async function fetchLatestCheckpoint(chatId) {
  if (!chatId) return null;

  const { data, error } = await supabase
    .from('chat_checkpoints')
    .select('id, summary, up_to_created_at, message_count, created_at')
    .eq('chat_id', chatId)
    .order('up_to_created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) return null;
    throw error;
  }

  return data || null;
}

async function fetchRecentRawMessages(chatId, { limit = CHAT_CONTEXT_WINDOW, afterCreatedAt = null } = {}) {
  let query = supabase
    .from('chat_messages')
    .select('id, role, content, created_at')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);

  if (afterCreatedAt) {
    query = query.gt('created_at', afterCreatedAt);
  }

  const { data, error } = await query;
  if (error) throw error;

  return normalizeMessages(data).reverse();
}

export async function buildModelConversation({ chatId, requestMessages, systemPrompt, log }) {
  if (!chatId) {
    return [{ role: 'system', content: systemPrompt }, ...(requestMessages || []).slice(-CHAT_CONTEXT_WINDOW)];
  }

  try {
    const checkpoint = await fetchLatestCheckpoint(chatId);
    const recentMessages = await fetchRecentRawMessages(chatId, {
      limit: CHAT_CONTEXT_WINDOW,
      afterCreatedAt: checkpoint?.up_to_created_at || null,
    });

    const contextMessages = [{ role: 'system', content: systemPrompt }];

    if (checkpoint?.summary) {
      contextMessages.push({
        role: 'system',
        content: `Conversation summary so far:\n${checkpoint.summary}`,
      });
    }

    return [...contextMessages, ...recentMessages.map(({ role, content }) => ({ role, content }))];
  } catch (error) {
    log?.warn?.('Falling back to request messages for model context', error);
    return [{ role: 'system', content: systemPrompt }, ...(requestMessages || []).slice(-CHAT_CONTEXT_WINDOW)];
  }
}

export async function updateChatMetadata(chatId, { lastMessagePreview = null, activeSummary } = {}) {
  if (!chatId) return;

  const timestamp = new Date().toISOString();
  let messageCount = null;

  const countResult = await supabase
    .from('chat_messages')
    .select('*', { count: 'exact', head: true })
    .eq('chat_id', chatId);

  if (!countResult.error) {
    messageCount = countResult.count ?? null;
  }

  const payload = {
    updated_at: timestamp,
    last_message_at: timestamp,
    last_message_preview: lastMessagePreview ? String(lastMessagePreview).slice(0, 240) : null,
    active_summary: activeSummary,
  };

  if (messageCount !== null) {
    payload.message_count = messageCount;
  }

  const updateResult = await supabase
    .from('chats')
    .update(payload)
    .eq('id', chatId);

  if (!updateResult.error) return;
  if (!isSchemaMissingError(updateResult.error)) throw updateResult.error;

  await supabase
    .from('chats')
    .update({ updated_at: timestamp })
    .eq('id', chatId);
}

export async function compactChatHistory({ chatId, openai, log }) {
  if (!chatId || !openai) return;

  const countResult = await supabase
    .from('chat_messages')
    .select('*', { count: 'exact', head: true })
    .eq('chat_id', chatId);

  if (countResult.error) {
    log?.warn?.('Skipping compaction because message count failed', countResult.error);
    return;
  }

  if ((countResult.count || 0) < CHAT_CHECKPOINT_TRIGGER_MESSAGES) {
    return;
  }

  const latestCheckpoint = await fetchLatestCheckpoint(chatId);
  const { data: recentRows, error: recentError } = await supabase
    .from('chat_messages')
    .select('id, created_at')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(CHAT_RAW_RETAIN_COUNT);

  if (recentError || !recentRows?.length) {
    log?.warn?.('Skipping compaction because recent rows could not be loaded', recentError);
    return;
  }

  const cutoffCreatedAt = recentRows[recentRows.length - 1]?.created_at;
  if (!cutoffCreatedAt) return;

  let query = supabase
    .from('chat_messages')
    .select('role, content, created_at')
    .eq('chat_id', chatId)
    .lt('created_at', cutoffCreatedAt)
    .order('created_at', { ascending: true })
    .limit(CHAT_CHECKPOINT_BATCH_SIZE);

  if (latestCheckpoint?.up_to_created_at) {
    query = query.gt('created_at', latestCheckpoint.up_to_created_at);
  }

  const { data: candidateRows, error: candidateError } = await query;
  if (candidateError) {
    log?.warn?.('Skipping compaction because candidate rows failed to load', candidateError);
    return;
  }

  const candidates = normalizeMessages(candidateRows);
  if (candidates.length < CHAT_CHECKPOINT_MIN_MESSAGES) {
    return;
  }

  const conversationBlock = candidates
    .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
    .join('\n\n');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    max_tokens: 300,
    messages: [
      { role: 'system', content: CHAT_SUMMARY_PROMPT },
      ...(latestCheckpoint?.summary ? [{
        role: 'user',
        content: `Previous summary:\n${latestCheckpoint.summary}`,
      }] : []),
      {
        role: 'user',
        content: `Summarize this chat span:\n\n${conversationBlock}`,
      },
    ],
  });

  const summary = completion.choices?.[0]?.message?.content?.trim();
  if (!summary) return;

  const checkpointResult = await supabase
    .from('chat_checkpoints')
    .insert({
      chat_id: chatId,
      summary,
      up_to_created_at: candidates[candidates.length - 1].created_at,
      message_count: candidates.length,
    });

  if (checkpointResult.error) {
    if (isSchemaMissingError(checkpointResult.error)) {
      log?.warn?.('Checkpoint table is not available yet. Run the migration to enable compaction.');
      return;
    }

    throw checkpointResult.error;
  }

  await updateChatMetadata(chatId, { activeSummary: summary });
}
