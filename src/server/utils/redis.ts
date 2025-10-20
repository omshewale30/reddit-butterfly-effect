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
      await redis.setex(key, 604800, JSON.stringify(state)); // 7 days expiry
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
      const ttl = Math.floor((tomorrow.getTime() - Date.now()) / 1000);
      
      const count = await redis.incr(key);
      await redis.expire(key, ttl);
      return count;
    });
  }

  // Butterfly effect operations
  async createButterflyEffect(butterfly: ButterflyEffect): Promise<void> {
    return this.withRetry(async () => {
      const key = `butterfly:${butterfly.id}`;
      await redis.setex(key, 86400, JSON.stringify(butterfly)); // 24 hours expiry
      
      // Add to recent butterflies list
      const recentKey = `butterflies:recent:${butterfly.subreddit}`;
      await redis.lpush(recentKey, JSON.stringify(butterfly));
      await redis.ltrim(recentKey, 0, 49); // Keep last 50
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
      const data = await redis.lrange(key, 0, limit - 1);
      return data.map(item => JSON.parse(item));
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
      await redis.setex(key, 300, JSON.stringify(stats)); // 5 minutes expiry
    });
  }

  // Active users tracking
  async getActiveUsers(subreddit: string): Promise<string[]> {
    return this.withRetry(async () => {
      const pattern = `user:${subreddit}:*:state`;
      const keys = await redis.keys(pattern);
      return keys.map(key => {
        const parts = key.split(':');
        return parts[2]; // Extract username
      });
    });
  }

  // Narrative caching
  async getCachedNarrative(butterflyId: string): Promise<string | null> {
    return this.withRetry(async () => {
      const key = `narrative:${butterflyId}`;
      return await redis.get(key);
    });
  }

  async setCachedNarrative(butterflyId: string, narrative: string): Promise<void> {
    return this.withRetry(async () => {
      const key = `narrative:${butterflyId}`;
      await redis.setex(key, 3600, narrative); // 1 hour expiry
    });
  }

  async getDailyNarrative(subreddit: string): Promise<string | null> {
    return this.withRetry(async () => {
      const today = new Date().toISOString().split('T')[0];
      const key = `narrative:daily:${subreddit}:${today}`;
      return await redis.get(key);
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
      const ttl = Math.floor((tomorrow.getTime() - Date.now()) / 1000);
      
      await redis.setex(key, ttl, narrative);
    });
  }
}

export const redisManager = RedisManager.getInstance();