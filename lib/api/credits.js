'use client';

import { apiUtil } from '@/lib/api/apiUtil';

export const creditsApi = {
  getBalance() {
    return apiUtil.get('/api/credits');
  },

  deduct(action, metadata) {
    return apiUtil.post('/api/credits/deduct', {
      action,
      ...(metadata ? { metadata } : {}),
    });
  },
};
