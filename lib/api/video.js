'use client';

import { apiUtil } from '@/lib/api/apiUtil';

export const videoApi = {
  list(params, options = {}) {
    return apiUtil.get('/api/video', { ...options, params });
  },

  detail(videoId, options = {}) {
    return apiUtil.get('/api/video/detail', {
      ...options,
      params: { videoId },
    });
  },

  content(videoId, platform, options = {}) {
    return apiUtil.get('/api/video/content', {
      ...options,
      params: { videoId, platform },
    });
  },

  analysis(videoId, platform, options = {}) {
    return apiUtil.get('/api/video/analysis', {
      ...options,
      params: { videoId, platform },
    });
  },

  analyze(platform, identifier, payload) {
    return apiUtil.post(`/api/analyze/${platform}/${identifier}`, payload);
  },

  transcript(payload) {
    return apiUtil.post('/api/social/transcript', payload);
  },
};
