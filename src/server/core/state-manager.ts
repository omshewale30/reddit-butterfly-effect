import { UserRealityState, StateChange } from "../../shared/types/api.js";
import { GAME_CONSTANTS } from "../../shared/types/game.js";
import { redisManager } from "../utils/redis.js";
import { redis } from "@devvit/web/server";

/**
 * Advanced state management system for user reality states
 * Handles state persistence, validation, history tracking, and decay
 * 
 * Task 2.3 Implementation:
 * - updateUserState function with bounds checking (-1.0 to +1.0 for all values)
 * - getUserState function with Redis caching and default state initialization
 * - State change history tracking for the last 10 butterfly effects per user
 * - State decay system where extreme values gradually return toward neutral
 */
export class StateManager {
  private static instance: StateManager;

  public static getInstance(): StateManager {
    if (!StateManager.instance) {
      StateManager.instance = new StateManager();
    }
    return StateManager.instance;
  }

  /**
   * Get user state with Redis caching and default state initialization
   * Implements bounds checking and automatic state decay
   */
  async getUserState(username: string, subreddit: string): Promise<UserRealityState> {
    try {
      // Add user to active users list
      await redisManager.addActiveUser(subreddit, username);

      // Try to get from Redis cache first
      let userState = await redisManager.getUserState(subreddit, username);

      if (!userState) {
        // Create default state if doesn't exist
        userState = this.createDefaultUserState(username, subreddit);
        await this.updateUserState(username, subreddit, userState);
        console.log(`Created default state for new user: ${username}`);
      } else {
        // Apply any pending decay and update choices remaining
        userState = await this.applyStateDecay(userState);
        userState = await this.updateChoicesRemaining(userState, subreddit);
      }

      return userState;
    } catch (error) {
      console.error(`Failed to get user state for ${username}:`, error);
      // Return default state as fallback
      return this.createDefaultUserState(username, subreddit);
    }
  }

  /**
   * Update user state with comprehensive bounds checking (-1.0 to +1.0 for all values)
   * Validates all state values and updates visual properties
   */
  async updateUserState(
    username: string,
    subreddit: string,
    newState: UserRealityState
  ): Promise<UserRealityState> {
    try {
      // Validate and clamp all state values to bounds
      const validatedState = this.validateAndClampState(newState);

      // Update visual properties based on state values
      validatedState.colorFilter = this.calculateColorFilter(validatedState.temperature);
      validatedState.particleDensity = this.calculateParticleDensity(validatedState.energy);
      validatedState.backgroundShift = this.calculateBackgroundShift(validatedState.inspiration);

      // Save to Redis with expiration
      await redisManager.setUserState(subreddit, username, validatedState);

      // Log state change for debugging
      console.log(`Updated state for ${username}: temp=${validatedState.temperature.toFixed(3)}, energy=${validatedState.energy.toFixed(3)}, inspiration=${validatedState.inspiration.toFixed(3)}`);

      return validatedState;
    } catch (error) {
      console.error(`Failed to update user state for ${username}:`, error);
      throw error;
    }
  }

  /**
   * Apply state changes with advanced validation and effects
   * Supports momentum, decay, and history tracking options
   */
  async applyStateChanges(
    username: string,
    subreddit: string,
    changes: StateChange,
    options?: {
      momentum?: boolean;
      decay?: boolean;
      trackHistory?: boolean;
    }
  ): Promise<UserRealityState> {
    const currentState = await this.getUserState(username, subreddit);
    const opts = { momentum: true, decay: true, trackHistory: true, ...options };

    // Calculate new state values
    let newState = { ...currentState };

    // Apply momentum if enabled (larger changes have slightly more impact)
    let momentumFactor = 1.0;
    if (opts.momentum) {
      const totalChange = Math.abs(changes.temperature) + Math.abs(changes.energy) + Math.abs(changes.inspiration);
      momentumFactor = 1.0 + (totalChange * 0.1);
    }

    // Apply changes with momentum
    newState.temperature += changes.temperature * momentumFactor;
    newState.energy += changes.energy * momentumFactor;
    newState.inspiration += changes.inspiration * momentumFactor;

    // Apply natural decay if enabled
    if (opts.decay) {
      newState = this.applyNaturalDecay(newState);
    }

    // Track state change history if enabled
    if (opts.trackHistory) {
      await this.addStateChangeToHistory(username, subreddit, changes, currentState, newState);
    }

    // Update and return the new state
    return await this.updateUserState(username, subreddit, newState);
  }

  /**
   * Get state change history for the last 10 butterfly effects per user
   */
  async getStateChangeHistory(username: string, subreddit: string, limit: number = 10): Promise<StateChangeHistoryEntry[]> {
    try {
      const historyKey = `user:${subreddit}:${username}:history`;
      const historyData = await redis.hGetAll(historyKey);

      if (!historyData) return [];

      // Convert hash to array and sort by timestamp (key) descending
      const entries = Object.entries(historyData)
        .sort(([a], [b]) => parseInt(b) - parseInt(a)) // Sort by timestamp descending (most recent first)
        .slice(0, limit)
        .map(([, value]) => JSON.parse(value));

      return entries;
    } catch (error) {
      console.error(`Failed to get state change history for ${username}:`, error);
      return [];
    }
  }

  /**
   * Create default user state with neutral values
   */
  private createDefaultUserState(username: string, subreddit: string): UserRealityState {
    return {
      username,
      subreddit,
      temperature: 0.0,
      energy: 0.0,
      inspiration: 0.0,
      choicesRemaining: GAME_CONSTANTS.DAILY_CHOICES,
      lastChoiceTime: 0,
      totalButterfliesCreated: 0,
      colorFilter: 'neutral',
      particleDensity: 0.5,
      backgroundShift: 0.0
    };
  }

  /**
   * Validate and clamp state values to bounds (-1.0 to +1.0)
   */
  private validateAndClampState(state: UserRealityState): UserRealityState {
    const clampedState = { ...state };

    // Clamp core state values to bounds (-1.0 to +1.0)
    clampedState.temperature = this.clampValue(
      clampedState.temperature,
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );

    clampedState.energy = this.clampValue(
      clampedState.energy,
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );

    clampedState.inspiration = this.clampValue(
      clampedState.inspiration,
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );

    // Validate metadata values
    clampedState.choicesRemaining = Math.max(0, Math.min(GAME_CONSTANTS.DAILY_CHOICES, clampedState.choicesRemaining));
    clampedState.lastChoiceTime = Math.max(0, clampedState.lastChoiceTime);
    clampedState.totalButterfliesCreated = Math.max(0, clampedState.totalButterfliesCreated);

    // Validate visual properties
    clampedState.particleDensity = this.clampValue(clampedState.particleDensity, 0.1, 2.0);
    clampedState.backgroundShift = this.clampValue(clampedState.backgroundShift, -0.5, 0.5);

    return clampedState;
  }

  /**
   * State decay system where extreme values gradually return toward neutral
   */
  private applyNaturalDecay(state: UserRealityState): UserRealityState {
    const decayedState = { ...state };
    const decayFactor = 0.02; // 2% decay per state change

    // Apply decay toward neutral (0.0)
    decayedState.temperature *= (1 - decayFactor);
    decayedState.energy *= (1 - decayFactor);
    decayedState.inspiration *= (1 - decayFactor);

    // If values are very close to zero, set them to zero
    const threshold = 0.01;
    if (Math.abs(decayedState.temperature) < threshold) decayedState.temperature = 0.0;
    if (Math.abs(decayedState.energy) < threshold) decayedState.energy = 0.0;
    if (Math.abs(decayedState.inspiration) < threshold) decayedState.inspiration = 0.0;

    return decayedState;
  }

  /**
   * Apply time-based state decay for inactive users
   */
  private async applyStateDecay(state: UserRealityState): Promise<UserRealityState> {
    const now = Date.now();
    const timeSinceLastChoice = now - state.lastChoiceTime;

    // Apply decay based on time since last choice (1 hour = 1% additional decay)
    const timeDecayFactor = Math.min(0.1, (timeSinceLastChoice / (60 * 60 * 1000)) * 0.01);

    if (timeDecayFactor > 0) {
      const decayedState = { ...state };

      decayedState.temperature *= (1 - timeDecayFactor);
      decayedState.energy *= (1 - timeDecayFactor);
      decayedState.inspiration *= (1 - timeDecayFactor);

      return decayedState;
    }

    return state;
  }

  /**
   * Update choices remaining based on current day
   */
  private async updateChoicesRemaining(state: UserRealityState, subreddit: string): Promise<UserRealityState> {
    try {
      const dailyChoices = await redisManager.getDailyChoiceCount(subreddit, state.username);
      const updatedState = { ...state };
      updatedState.choicesRemaining = Math.max(0, GAME_CONSTANTS.DAILY_CHOICES - dailyChoices);
      return updatedState;
    } catch (error) {
      console.error(`Failed to update choices remaining for ${state.username}:`, error);
      return state;
    }
  }

  /**
   * Add state change to history tracking (last 10 butterfly effects per user)
   */
  private async addStateChangeToHistory(
    username: string,
    subreddit: string,
    changes: StateChange,
    beforeState: UserRealityState,
    afterState: UserRealityState
  ): Promise<void> {
    const historyEntry: StateChangeHistoryEntry = {
      timestamp: Date.now(),
      changes,
      beforeState: {
        temperature: beforeState.temperature,
        energy: beforeState.energy,
        inspiration: beforeState.inspiration
      },
      afterState: {
        temperature: afterState.temperature,
        energy: afterState.energy,
        inspiration: afterState.inspiration
      },
      source: 'choice' // Could be 'choice', 'ripple', 'decay', etc.
    };

    const historyKey = `user:${subreddit}:${username}:history`;

    try {
      // Use hash to store history with timestamp as key (since lists aren't fully supported)
      const timestamp = Date.now().toString();
      await redis.hSet(historyKey, { [timestamp]: JSON.stringify(historyEntry) });

      // Clean up old entries (keep only last 10)
      const allHistory = await redis.hGetAll(historyKey);
      if (allHistory && Object.keys(allHistory).length > 10) {
        const sortedKeys = Object.keys(allHistory).sort((a, b) => parseInt(b) - parseInt(a));
        const keysToDelete = sortedKeys.slice(10);
        for (const key of keysToDelete) {
          await redis.hDel(historyKey, [key]);
        }
      }

      // Set expiration (7 days)
      await redis.expire(historyKey, 604800);
    } catch (error) {
      console.error(`Failed to add state change to history for ${username}:`, error);
      // Don't throw error as this is not critical
    }
  }

  /**
   * Calculate color filter based on temperature
   */
  private calculateColorFilter(temperature: number): string {
    if (temperature > 0.3) return 'warm';
    if (temperature < -0.3) return 'cool';
    return 'neutral';
  }

  /**
   * Calculate particle density based on energy
   */
  private calculateParticleDensity(energy: number): number {
    return this.clampValue(0.5 + (energy * 0.5), 0.1, 2.0);
  }

  /**
   * Calculate background shift based on inspiration
   */
  private calculateBackgroundShift(inspiration: number): number {
    return this.clampValue(inspiration * 0.5, -0.5, 0.5);
  }

  /**
   * Clamp value between min and max
   */
  private clampValue(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Get state statistics for a user
   */
  async getUserStateStatistics(username: string, subreddit: string): Promise<UserStateStatistics> {
    const currentState = await this.getUserState(username, subreddit);
    const history = await this.getStateChangeHistory(username, subreddit, 10);

    // Calculate statistics
    const totalMagnitude = Math.abs(currentState.temperature) + Math.abs(currentState.energy) + Math.abs(currentState.inspiration);
    const dominantState = this.getDominantState(currentState);
    const recentActivity = history.length;
    const averageChangeRate = this.calculateAverageChangeRate(history);

    return {
      currentState,
      totalMagnitude,
      dominantState,
      recentActivity,
      averageChangeRate,
      historyCount: history.length
    };
  }

  /**
   * Get the dominant state (highest absolute value)
   */
  private getDominantState(state: UserRealityState): 'temperature' | 'energy' | 'inspiration' | 'balanced' {
    const absTemp = Math.abs(state.temperature);
    const absEnergy = Math.abs(state.energy);
    const absInspiration = Math.abs(state.inspiration);

    const maxValue = Math.max(absTemp, absEnergy, absInspiration);

    if (maxValue < 0.2) return 'balanced';

    if (absTemp === maxValue) return 'temperature';
    if (absEnergy === maxValue) return 'energy';
    return 'inspiration';
  }

  /**
   * Calculate average rate of change from history
   */
  private calculateAverageChangeRate(history: StateChangeHistoryEntry[]): number {
    if (history.length < 2) return 0;

    let totalChange = 0;
    for (const entry of history) {
      const changeAmount = Math.abs(entry.changes.temperature) +
        Math.abs(entry.changes.energy) +
        Math.abs(entry.changes.inspiration);
      totalChange += changeAmount;
    }

    return totalChange / history.length;
  }

  /**
   * Reset user state to default (admin function)
   */
  async resetUserState(username: string, subreddit: string): Promise<UserRealityState> {
    const defaultState = this.createDefaultUserState(username, subreddit);
    return await this.updateUserState(username, subreddit, defaultState);
  }

  /**
   * Bulk update multiple users (for community events)
   */
  async bulkUpdateUserStates(
    updates: Array<{ username: string; subreddit: string; changes: StateChange }>,
    options?: { momentum?: boolean; decay?: boolean; trackHistory?: boolean }
  ): Promise<UserRealityState[]> {
    const results: UserRealityState[] = [];

    for (const update of updates) {
      try {
        const newState = await this.applyStateChanges(
          update.username,
          update.subreddit,
          update.changes,
          options
        );
        results.push(newState);
      } catch (error) {
        console.error(`Failed to update state for ${update.username}:`, error);
        // Continue with other updates even if one fails
      }
    }

    return results;
  }

  /**
   * Get community state summary
   */
  async getCommunityStateSummary(subreddit: string): Promise<CommunityStateSummary> {
    try {
      const activeUsers = await redisManager.getActiveUsers(subreddit);

      if (activeUsers.length === 0) {
        return {
          totalUsers: 0,
          averageTemperature: 0,
          averageEnergy: 0,
          averageInspiration: 0,
          dominantTrend: 'balanced',
          extremeUsers: []
        };
      }

      let totalTemp = 0, totalEnergy = 0, totalInspiration = 0;
      const extremeUsers: string[] = [];

      for (const username of activeUsers) {
        const userState = await redisManager.getUserState(subreddit, username);
        if (userState) {
          totalTemp += userState.temperature;
          totalEnergy += userState.energy;
          totalInspiration += userState.inspiration;

          // Check for extreme states (> 0.7 in any dimension)
          const maxState = Math.max(
            Math.abs(userState.temperature),
            Math.abs(userState.energy),
            Math.abs(userState.inspiration)
          );
          if (maxState > 0.7) {
            extremeUsers.push(username);
          }
        }
      }

      const avgTemp = totalTemp / activeUsers.length;
      const avgEnergy = totalEnergy / activeUsers.length;
      const avgInspiration = totalInspiration / activeUsers.length;

      // Determine dominant trend
      const maxAvg = Math.max(Math.abs(avgTemp), Math.abs(avgEnergy), Math.abs(avgInspiration));
      let dominantTrend: 'temperature' | 'energy' | 'inspiration' | 'balanced' = 'balanced';

      if (maxAvg > 0.2) {
        if (Math.abs(avgTemp) === maxAvg) dominantTrend = 'temperature';
        else if (Math.abs(avgEnergy) === maxAvg) dominantTrend = 'energy';
        else dominantTrend = 'inspiration';
      }

      return {
        totalUsers: activeUsers.length,
        averageTemperature: avgTemp,
        averageEnergy: avgEnergy,
        averageInspiration: avgInspiration,
        dominantTrend,
        extremeUsers
      };
    } catch (error) {
      console.error(`Failed to get community state summary for ${subreddit}:`, error);
      return {
        totalUsers: 0,
        averageTemperature: 0,
        averageEnergy: 0,
        averageInspiration: 0,
        dominantTrend: 'balanced',
        extremeUsers: []
      };
    }
  }
}

/**
 * State change history entry interface
 */
export interface StateChangeHistoryEntry {
  timestamp: number;
  changes: StateChange;
  beforeState: {
    temperature: number;
    energy: number;
    inspiration: number;
  };
  afterState: {
    temperature: number;
    energy: number;
    inspiration: number;
  };
  source: 'choice' | 'ripple' | 'decay' | 'admin' | 'event';
}

/**
 * User state statistics interface
 */
export interface UserStateStatistics {
  currentState: UserRealityState;
  totalMagnitude: number;
  dominantState: 'temperature' | 'energy' | 'inspiration' | 'balanced';
  recentActivity: number;
  averageChangeRate: number;
  historyCount: number;
}

/**
 * Community state summary interface
 */
export interface CommunityStateSummary {
  totalUsers: number;
  averageTemperature: number;
  averageEnergy: number;
  averageInspiration: number;
  dominantTrend: 'temperature' | 'energy' | 'inspiration' | 'balanced';
  extremeUsers: string[];
}

export const stateManager = StateManager.getInstance();