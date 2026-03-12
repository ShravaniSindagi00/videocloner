'use client';

import { apiUtil } from '@/lib/api/apiUtil';

export const creatorsApi = {
  list(params, options = {}) {
    return apiUtil.get('/api/creators', { ...options, params });
  },

  create(payload) {
    return apiUtil.post('/api/creators', payload);
  },

  remove(id) {
    return apiUtil.delete('/api/creators', {
      params: { id },
    });
  },
};
