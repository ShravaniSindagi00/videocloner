function isAbsoluteUrl(url) {
  return /^https?:\/\//i.test(url);
}

function getServerBaseUrl() {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  if (process.env.APP_URL) {
    return process.env.APP_URL;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return 'http://localhost:3000';
}

function buildUrl(url, params) {
  const resolvedUrl = isAbsoluteUrl(url)
    ? url
    : typeof window === 'undefined'
      ? new URL(url, getServerBaseUrl()).toString()
      : url;

  if (!params || Object.keys(params).length === 0) {
    return resolvedUrl;
  }

  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, String(item)));
      return;
    }

    query.set(key, String(value));
  });

  const qs = query.toString();
  if (!qs) {
    return resolvedUrl;
  }

  return `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}${qs}`;
}

async function parseResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

async function request(method, url, payload, options = {}) {
  const {
    params,
    headers,
    signal,
    credentials = 'include',
  } = options;

  const requestHeaders = new Headers(headers || {});
  const init = {
    method,
    headers: requestHeaders,
    signal,
    credentials,
  };

  if (payload !== undefined && payload !== null) {
    if (!requestHeaders.has('Content-Type')) {
      requestHeaders.set('Content-Type', 'application/json');
    }
    init.body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  }

  const response = await fetch(buildUrl(url, params), init);
  const data = await parseResponse(response);

  if (!response.ok) {
    const error = new Error(
      (typeof data === 'object' && data?.error) ||
      response.statusText ||
      'Request failed'
    );

    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const apiUtil = {
  get(url, options) {
    return request('GET', url, null, options);
  },

  post(url, payload, options) {
    return request('POST', url, payload, options);
  },

  put(url, payload, options) {
    return request('PUT', url, payload, options);
  },

  patch(url, payload, options) {
    return request('PATCH', url, payload, options);
  },

  delete(url, options) {
    return request('DELETE', url, null, options);
  },
};
