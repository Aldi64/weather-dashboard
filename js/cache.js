// cache.js

const CACHE_PREFIX = 'weatherDash:cache:';
const RECENTS_KEY = 'weatherDash:recents';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_RECENTS = 5;

export function getCacheKey(query) {
  if (typeof query === 'string') {
    return `${CACHE_PREFIX}${query.trim().toLowerCase()}`;
  }
  const lat = query.latitude.toFixed(2);
  const lon = query.longitude.toFixed(2);
  return `${CACHE_PREFIX}${lat},${lon}`;
}

export function getCached(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const { timestamp, data } = JSON.parse(raw);
    const age = Date.now() - timestamp;

    if (age > CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function setCache(key, data) {
  try {
    const payload = JSON.stringify({ timestamp: Date.now(), data });
    localStorage.setItem(key, payload);
  } catch {}
}

export function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(label) {
  try {
    const current = getRecentSearches().filter(
      (item) => item.toLowerCase() !== label.toLowerCase(),
    );
    const updated = [label, ...current].slice(0, MAX_RECENTS);
    localStorage.setItem(RECENTS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return getRecentSearches();
  }
}
