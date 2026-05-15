// Simple in-memory cache with TTL
const store = new Map();

function set(key, value, ttlMs) {
  const expiresAt = Date.now() + (ttlMs || 60000);
  store.set(key, { value, expiresAt });
}

function get(key) {
  const item = store.get(key);
  if (!item) return undefined;
  if (Date.now() > item.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return item.value;
}

function del(key) {
  store.delete(key);
}

function clear() {
  store.clear();
}

module.exports = { set, get, del, clear };



