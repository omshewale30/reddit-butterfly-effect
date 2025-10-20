import { redis } from "@devvit/web/server";
import { UserRealityState, ButterflyEffect, CommunityStats } from "../../shared/types/api.js";

/**
 * Redis connection manager with retry logic and error handling
 */
export class RedisManager {
  private static instance: RedisManager;

  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  /**
   * Execute Redis operation with retry logic
   */
  async withRetry<T>(operation: () => Promise<T>, retries = 3): Promise<T> {
    for (let i = 0; i < retries; i++) {
      try {
        return await operation();
      } catch (error) {
        if (i === retries - 1) throw error;
        await this.sleep(1000 * (i + 1)); // Exponential backoff
      }
    }
    throw new Error('Redis operation failed after retries');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // User state operations
  async getUserState(subreddit: string, username: string): Promise<UserRealityState | null> {
    return this.withRetry(async () => {
      const key = `user:${subreddit}:${username}:state`;
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    });
  }

  async setUserState(subreddit: string, username: string, state: UserRealityState): Promise<void> {
    return this.withRetry(async () => {
      const key = `user:${subreddit}:${username}:state`;
      await redis.set(key, JSON.stringify(state), { expiration: new Date(Date.now() + 604800 * 1000) }); // 7 days expiry
    });
  }

  // Daily choice tracking
  async getDailyChoiceCount(subreddit: string, username: string): Promise<number> {
    return this.withRetry(async () => {
      const today = new Date().toISOString().split('T')[0];
      const key = `user:${subreddit}:${username}:choices:${today}`;
      const count = await redis.get(key);
      return count ? parseInt(count) : 0;
    });
  }

  async incrementDailyChoiceCount(subreddit: string, username: string): Promise<number> {
    return this.withRetry(async () => {
      const today = new Date().toISOString().split('T')[0];
      const key = `user:${subreddit}:${username}:choices:${today}`;

      // Set expiry to end of day
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      const count = await redis.incrBy(key, 1);
      await redis.expire(key, Math.floor((tomorrow.getTime() - Date.now()) / 1000));
      return count;
    });
  }

  // Butterfly effect operations
  async createButterflyEffect(butterfly: ButterflyEffect): Promise<void> {
    return this.withRetry(async () => {
      const key = `butterfly:${butterfly.id}`;
      await redis.set(key, JSON.stringify(butterfly), { expiration: new Date(Date.now() + 86400 * 1000) }); // 24 hours expiry

      // Store recent butterflies in a hash instead of list (since lists aren't fully supported)
      const recentKey = `butterflies:recent:${butterfly.subreddit}`;
      const timestamp = Date.now().toString();
      await redis.hSet(recentKey, { [timestamp]: JSON.stringify(butterfly) });
      await redis.expire(recentKey, 86400); // 24 hours expiry
    });
  }

  async getButterflyEffect(butterflyId: string): Promise<ButterflyEffect | null> {
    return this.withRetry(async () => {
      const key = `butterfly:${butterflyId}`;
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    });
  }

  async getRecentButterflies(subreddit: string, limit = 10): Promise<ButterflyEffect[]> {
    return this.withRetry(async () => {
      const key = `butterflies:recent:${subreddit}`;
      const data = await redis.hGetAll(key);

      if (!data) return [];

      // Convert hash to array and sort by timestamp (key)
      const butterflies = Object.entries(data)
        .sort(([a], [b]) => parseInt(b) - parseInt(a)) // Sort by timestamp descending
        .slice(0, limit)
        .map(([, value]) => JSON.parse(value));

      return butterflies;
    });
  }

  // Community statistics
  async getCommunityStats(subreddit: string): Promise<CommunityStats | null> {
    return this.withRetry(async () => {
      const key = `community:${subreddit}:stats`;
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    });
  }

  async setCommunityStats(subreddit: string, stats: CommunityStats): Promise<void> {
    return this.withRetry(async () => {
      const key = `community:${subreddit}:stats`;
      await redis.set(key, JSON.stringify(stats), { expiration: new Date(Date.now() + 300 * 1000) }); // 5 minutes expiry
    });
  }

  // Active users tracking - use a hash to store active users since keys() isn't available
  async getActiveUsers(subreddit: string): Promise<string[]> {
    return this.withRetry(async () => {
      const key = `active_users:${subreddit}`;
      const users = await redis.hGetAll(key);
      return users ? Object.keys(users) : [];
    });
  }

  // Add user to active users list
  async addActiveUser(subreddit: string, username: string): Promise<void> {
    return this.withRetry(async () => {
      const key = `active_users:${subreddit}`;
      await redis.hSet(key, { [username]: Date.now().toString() });
      await redis.expire(key, 604800); // 7 days expiry
    });
  }

  // Narrative caching
  async getCachedNarrative(butterflyId: string): Promise<string | null> {
    return this.withRetry(async () => {
      const key = `narrative:${butterflyId}`;
      const result = await redis.get(key);
      return result || null;
    });
  }

  async setCachedNarrative(butterflyId: string, narrative: string): Promise<void> {
    return this.withRetry(async () => {
      const key = `narrative:${butterflyId}`;
      await redis.set(key, narrative, { expiration: new Date(Date.now() + 3600 * 1000) }); // 1 hour expiry
    });
  }

  async getDailyNarrative(subreddit: string): Promise<string | null> {
    return this.withRetry(async () => {
      const today = new Date().toISOString().split('T')[0];
      const key = `narrative:daily:${subreddit}:${today}`;
      const result = await redis.get(key);
      return result || null;
    });
  }

  async setDailyNarrative(subreddit: string, narrative: string): Promise<void> {
    return this.withRetry(async () => {
      const today = new Date().toISOString().split('T')[0];
      const key = `narrative:daily:${subreddit}:${today}`;

      // Set expiry to end of day
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      await redis.set(key, narrative, { expiration: tomorrow });
    });
  }
}

export const redisManager = RedisManager.getInstance();