'use client';

import { apiUtil } from '@/lib/api/apiUtil';

export const chatsApi = {
  list(params) {
    return apiUtil.get('/api/chats', { params });
  },

  get(chatId, params) {
    return apiUtil.get(`/api/chats/${chatId}`, { params });
  },

  update(chatId, payload) {
    return apiUtil.patch(`/api/chats/${chatId}`, payload);
  },

  delete(chatId) {
    return apiUtil.delete(`/api/chats/${chatId}`);
  },

  chargeStatus(requestId) {
    return apiUtil.get('/api/chat/charge', {
      params: { requestId },
    });
  },

  sendMessage(payload) {
    return apiUtil.post('/api/chat', payload);
  },
};
