// Client-side storage wrapper
export const Storage = {
  get(key, def) {
    if (typeof window === 'undefined') return def;
    try {
      return JSON.parse(localStorage.getItem(key)) || def;
    } catch {
      return def;
    }
  },

  set(key, val) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  }
};

