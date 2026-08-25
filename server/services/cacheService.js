/**
 * Lightweight, high-performance in-memory cache with TTL and key invalidation.
 * Stores cached blockchain reads (owner, metadata, supply, escrow status) in a Map.
 */
class InMemoryCacheService {
  constructor() {
    this.cache = new Map();
    this.defaultTTL = 60 * 1000; // 60 seconds default
  }

  async get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  async set(key, value, ttlSeconds = 60) {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { value, expiresAt });
    return value;
  }

  async del(key) {
    return this.cache.delete(key);
  }

  async invalidateToken(tokenId) {
    const keys = [
      `owner:${tokenId}`,
      `metadata:${tokenId}`,
      `property:${tokenId}`,
      `escrow:${tokenId}`,
      `totalSupply`
    ];

    for (const key of keys) {
      this.cache.delete(key);
    }
  }

  async flush() {
    this.cache.clear();
  }
}

module.exports = new InMemoryCacheService();
