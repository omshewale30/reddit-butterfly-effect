import { 
  UserRealityState, 
  ButterflyEffect, 
  ChoiceOption, 
  RippleEffect,
  StateChange 
} from "../../shared/types/api.js";
import { GAME_CONSTANTS } from "../../shared/types/game.js";
import { selectWeightedChoice } from "../../shared/data/choiceTemplates.js";
import { redisManager } from "../utils/redis.js";
import { generateUniqueId } from "../utils/helpers.js";

/**
 * Core butterfly effect engine that processes choices and manages game state
 */
export class ButterflyEngine {
  private static instance: ButterflyEngine;
  
  public static getInstance(): ButterflyEngine {
    if (!ButterflyEngine.instance) {
      ButterflyEngine.instance = new ButterflyEngine();
    }
    return ButterflyEngine.instance;
  }

  /**
   * Get user state or create default state if doesn't exist
   */
  async getUserStateOrCreate(username: string, subreddit: string): Promise<UserRealityState> {
    let userState = await redisManager.getUserState(subreddit, username);
    
    if (!userState) {
      // Create default user state
      userState = this.createDefaultUserState(username, subreddit);
      await redisManager.setUserState(subreddit, username, userState);
    } else {
      // Update choices remaining based on current day
      const dailyChoices = await redisManager.getDailyChoiceCount(subreddit, username);
      userState.choicesRemaining = Math.max(0, GAME_CONSTANTS.DAILY_CHOICES - dailyChoices);
    }
    
    return userState;
  }

  /**
   * Create default user state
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
   * Generate a sophisticated choice for the user based on their current state
   * Uses enhanced algorithms for contextual and personalized choice selection
   */
  generateChoiceForUser(userState: UserRealityState): ChoiceOption {
    // Get actual community size
    const communitySize = this.getCommunitySize(userState.subreddit);
    
    // Use enhanced choice generation with user preferences
    const preferences = this.inferUserPreferences(userState);
    
    return selectWeightedChoice(
      userState.temperature,
      userState.energy,
      userState.inspiration,
      communitySize,
      preferences
    );
  }

  /**
   * Get community size for choice generation
   */
  private getCommunitySize(_subreddit: string): number {
    // This would ideally be cached or retrieved from community stats
    // For now, return a reasonable default that will be updated in real-time
    return 10; // Will be enhanced to get actual community size
  }

  /**
   * Infer user preferences based on their state and history
   */
  private inferUserPreferences(userState: UserRealityState): any {
    const preferences: any = {};

    // Infer preferences based on current state extremes
    if (Math.abs(userState.temperature) > 0.6 || Math.abs(userState.energy) > 0.6 || Math.abs(userState.inspiration) > 0.6) {
      preferences.preferContextual = true; // Prefer contextual choices for extreme states
    }

    // Infer balance-seeking behavior
    const stateImbalance = Math.abs(userState.temperature) + Math.abs(userState.energy) + Math.abs(userState.inspiration);
    if (stateImbalance > 1.5) {
      preferences.balanceSeeker = true;
    }

    // Prefer advanced choices for experienced users
    if (userState.totalButterfliesCreated > 5) {
      preferences.preferAdvanced = true;
    }

    // Avoid repetitive choice types (this could be enhanced with choice history)
    if (userState.totalButterfliesCreated > 0) {
      // For now, slightly prefer inspiration choices as they're often most engaging
      preferences.preferredTypes = ['inspiration'];
    }

    return preferences;
  }

  /**
   * Get a personalized choice recommendation with explanation
   */
  async getPersonalizedChoiceRecommendation(userState: UserRealityState): Promise<{
    choice: ChoiceOption;
    explanation: string;
    alternatives: ChoiceOption[];
  }> {
    const communitySize = this.getCommunitySize(userState.subreddit);
    const preferences = this.inferUserPreferences(userState);
    
    // Import the function from choice templates
    const { getPersonalizedChoice, getAvailableChoices } = await import('../../shared/data/choiceTemplates.js');
    
    // Get personalized recommendation
    const recommendation = getPersonalizedChoice(
      userState.temperature,
      userState.energy,
      userState.inspiration,
      communitySize,
      preferences
    );
    
    // Get alternative choices
    const allAvailable = getAvailableChoices(
      userState.temperature,
      userState.energy,
      userState.inspiration,
      communitySize
    );
    
    const alternatives = allAvailable
      .filter(choice => choice.id !== recommendation.choice.id)
      .slice(0, 3); // Limit to 3 alternatives
    
    return {
      choice: recommendation.choice,
      explanation: recommendation.explanation,
      alternatives
    };
  }

  /**
   * Validate that a specific choice is available for the user
   */
  async validateChoiceAvailability(
    userState: UserRealityState,
    choiceId: string
  ): Promise<{ available: boolean; reason?: string }> {
    const communitySize = this.getCommunitySize(userState.subreddit);
    
    // Import validation function
    const { getAvailableChoices, validateChoiceForUser, CHOICE_TEMPLATES } = await import('../../shared/data/choiceTemplates.js');
    
    // Check if choice exists
    const choice = CHOICE_TEMPLATES[choiceId];
    if (!choice) {
      return { available: false, reason: 'Choice not found' };
    }
    
    // Check if choice is in available list
    const availableChoices = getAvailableChoices(
      userState.temperature,
      userState.energy,
      userState.inspiration,
      communitySize
    );
    
    const isAvailable = availableChoices.some(c => c.id === choiceId);
    if (!isAvailable) {
      return { available: false, reason: 'Choice not currently available' };
    }
    
    // Validate specific requirements
    const validation = validateChoiceForUser(
      choice,
      userState.temperature,
      userState.energy,
      userState.inspiration,
      communitySize
    );
    
    return { 
      available: validation.valid, 
      ...(validation.reason && { reason: validation.reason })
    };
  }

  /**
   * Process a user's choice and create butterfly effects
   * Enhanced with comprehensive validation and cooldown management
   */
  async processChoice(
    username: string,
    subreddit: string,
    choice: 'A' | 'B',
    choiceId: string
  ): Promise<{
    butterfly: ButterflyEffect;
    affectedUsers: string[];
    newUserState: UserRealityState;
  }> {
    // Step 1: Comprehensive eligibility validation
    await this.validateUserEligibility(username, subreddit);
    
    // Step 2: Get current user state
    const userState = await this.getUserStateOrCreate(username, subreddit);
    
    // Step 3: Validate choice cooldown (prevent rapid-fire choices)
    await this.validateChoiceCooldown(username, subreddit, userState);
    
    // Step 4: Validate and get choice option
    const choiceOption = await this.validateAndGetChoiceOption(userState, choiceId);
    
    // Step 5: Apply choice effects to user with enhanced state calculation
    const selectedOption = choice === 'A' ? choiceOption.optionA : choiceOption.optionB;
    const newUserState = await this.processUserStateChange(userState, selectedOption, choice);
    
    // Step 6: Select affected users with improved algorithm
    const affectedUsers = await this.selectRandomUsersEnhanced(subreddit, username, newUserState);
    
    // Step 7: Calculate sophisticated ripple effects
    const rippleEffects = await this.calculateRippleEffectsEnhanced(
      selectedOption.effects, 
      affectedUsers, 
      newUserState,
      subreddit
    );
    
    // Step 8: Apply ripple effects with transaction-like behavior
    await this.applyRippleEffectsEnhanced(subreddit, rippleEffects);
    
    // Step 9: Create and store butterfly effect record
    const butterfly = await this.createButterflyRecord(
      username, 
      subreddit, 
      choice, 
      choiceOption, 
      affectedUsers, 
      rippleEffects
    );
    
    // Step 10: Update community statistics
    await this.updateCommunityStatistics(subreddit, butterfly);

    return {
      butterfly,
      affectedUsers,
      newUserState
    };
  }

  /**
   * Validate user eligibility for making choices
   */
  private async validateUserEligibility(username: string, subreddit: string): Promise<void> {
    // Check if user exists and is valid
    if (!username || username.length === 0) {
      throw new Error('Invalid username');
    }
    
    if (!subreddit || subreddit.length === 0) {
      throw new Error('Invalid subreddit');
    }
    
    // Check daily choice limit
    const dailyChoices = await redisManager.getDailyChoiceCount(subreddit, username);
    if (dailyChoices >= GAME_CONSTANTS.DAILY_CHOICES) {
      const resetTime = this.getTimeUntilMidnight();
      throw new Error(`Daily choice limit reached. Resets in ${Math.ceil(resetTime / (60 * 60 * 1000))} hours.`);
    }
  }

  /**
   * Validate choice cooldown to prevent spam
   */
  private async validateChoiceCooldown(
    _username: string, 
    _subreddit: string, 
    userState: UserRealityState
  ): Promise<void> {
    const now = Date.now();
    const cooldownPeriod = 30000; // 30 seconds between choices
    
    if (userState.lastChoiceTime > 0 && (now - userState.lastChoiceTime) < cooldownPeriod) {
      const remainingCooldown = cooldownPeriod - (now - userState.lastChoiceTime);
      throw new Error(`Please wait ${Math.ceil(remainingCooldown / 1000)} seconds before making another choice.`);
    }
  }

  /**
   * Validate choice ID and get corresponding choice option
   */
  private async validateAndGetChoiceOption(
    userState: UserRealityState, 
    choiceId: string
  ): Promise<ChoiceOption> {
    // Generate the expected choice for this user
    const expectedChoice = this.generateChoiceForUser(userState);
    
    // For now, we'll be flexible with choice ID validation
    // In production, we'd store active choices per user and validate strictly
    if (choiceId !== expectedChoice.id) {
      console.warn(`Choice ID mismatch: expected ${expectedChoice.id}, got ${choiceId}. Using expected choice.`);
    }
    
    return expectedChoice;
  }

  /**
   * Process user state changes with enhanced calculations
   */
  private async processUserStateChange(
    userState: UserRealityState,
    selectedOption: any,
    _choice: 'A' | 'B'
  ): Promise<UserRealityState> {
    // Apply choice effects with momentum consideration
    const newUserState = this.applyStateChangesEnhanced(userState, selectedOption.effects);
    
    // Update user metadata
    newUserState.choicesRemaining -= 1;
    newUserState.lastChoiceTime = Date.now();
    newUserState.totalButterfliesCreated += 1;
    
    // Update visual state based on new values
    newUserState.colorFilter = this.getColorFilter(newUserState.temperature);
    newUserState.particleDensity = this.getParticleDensity(newUserState.energy);
    newUserState.backgroundShift = this.getBackgroundShift(newUserState.inspiration);

    // Increment daily choice count and save state
    await redisManager.incrementDailyChoiceCount(userState.subreddit, userState.username);
    await redisManager.setUserState(userState.subreddit, userState.username, newUserState);

    return newUserState;
  }

  /**
   * Enhanced state change application with momentum and decay
   */
  private applyStateChangesEnhanced(userState: UserRealityState, changes: StateChange): UserRealityState {
    const newState = { ...userState };
    
    // Apply momentum - larger changes have slightly more impact
    const momentumFactor = 1.0 + (Math.abs(changes.temperature + changes.energy + changes.inspiration) * 0.1);
    
    // Apply changes with bounds checking and momentum
    newState.temperature = this.clampValue(
      newState.temperature + (changes.temperature * momentumFactor),
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );
    
    newState.energy = this.clampValue(
      newState.energy + (changes.energy * momentumFactor),
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );
    
    newState.inspiration = this.clampValue(
      newState.inspiration + (changes.inspiration * momentumFactor),
      GAME_CONSTANTS.STATE_BOUNDS.min,
      GAME_CONSTANTS.STATE_BOUNDS.max
    );
    
    // Apply natural decay toward neutral (very slight)
    const decayFactor = 0.02;
    newState.temperature *= (1 - decayFactor);
    newState.energy *= (1 - decayFactor);
    newState.inspiration *= (1 - decayFactor);
    
    return newState;
  }

  /**
   * Get time until midnight for choice reset calculation
   */
  private getTimeUntilMidnight(): number {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.getTime() - now.getTime();
  }



  /**
   * Clamp value between min and max
   */
  private clampValue(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Get color filter based on temperature
   */
  private getColorFilter(temperature: number): string {
    if (temperature > 0.3) return 'warm';
    if (temperature < -0.3) return 'cool';
    return 'neutral';
  }

  /**
   * Get particle density based on energy
   */
  private getParticleDensity(energy: number): number {
    return this.clampValue(0.5 + (energy * 0.5), 0.1, 2.0);
  }

  /**
   * Get background shift based on inspiration
   */
  private getBackgroundShift(inspiration: number): number {
    return this.clampValue(inspiration * 0.5, -0.5, 0.5);
  }

  /**
   * Enhanced user selection algorithm with weighted probability
   */
  private async selectRandomUsersEnhanced(
    subreddit: string, 
    excludeUsername: string,
    creatorState: UserRealityState
  ): Promise<string[]> {
    const activeUsers = await redisManager.getActiveUsers(subreddit);
    const eligibleUsers = activeUsers.filter(user => user !== excludeUsername);
    
    if (eligibleUsers.length === 0) {
      return [];
    }
    
    // Determine number of users to affect (2-3, weighted by creator's energy)
    const baseUsers = GAME_CONSTANTS.RIPPLE_USERS.min;
    const maxAdditional = GAME_CONSTANTS.RIPPLE_USERS.max - GAME_CONSTANTS.RIPPLE_USERS.min;
    
    // Higher energy = more likely to affect more users
    const energyBonus = Math.max(0, creatorState.energy) * 0.5;
    const numUsers = Math.min(
      eligibleUsers.length,
      baseUsers + Math.floor((Math.random() + energyBonus) * maxAdditional)
    );
    
    // Weight users by their current state similarity (opposites attract more ripples)
    const weightedUsers = await this.calculateUserWeights(eligibleUsers, creatorState, subreddit);
    
    // Select users using weighted random selection
    const selectedUsers: string[] = [];
    const availableUsers = [...weightedUsers];
    
    for (let i = 0; i < numUsers && availableUsers.length > 0; i++) {
      const totalWeight = availableUsers.reduce((sum, user) => sum + user.weight, 0);
      let random = Math.random() * totalWeight;
      
      for (let j = 0; j < availableUsers.length; j++) {
        const user = availableUsers[j];
        if (user) {
          random -= user.weight;
          if (random <= 0) {
            selectedUsers.push(user.username);
            availableUsers.splice(j, 1);
            break;
          }
        }
      }
    }
    
    return selectedUsers;
  }

  /**
   * Calculate weights for user selection based on state compatibility
   */
  private async calculateUserWeights(
    eligibleUsers: string[], 
    creatorState: UserRealityState, 
    subreddit: string
  ): Promise<Array<{ username: string; weight: number }>> {
    const weightedUsers: Array<{ username: string; weight: number }> = [];
    
    for (const username of eligibleUsers) {
      const userState = await redisManager.getUserState(subreddit, username);
      let weight = 1.0; // Base weight
      
      if (userState) {
        // Calculate state differences (opposites attract more ripples)
        const tempDiff = Math.abs(creatorState.temperature - userState.temperature);
        const energyDiff = Math.abs(creatorState.energy - userState.energy);
        const inspirationDiff = Math.abs(creatorState.inspiration - userState.inspiration);
        
        // Higher differences = higher weight (more likely to be affected)
        weight = 1.0 + (tempDiff + energyDiff + inspirationDiff) * 0.5;
        
        // Recent activity bonus (users who made choices recently are more "connected")
        const timeSinceLastChoice = Date.now() - userState.lastChoiceTime;
        if (timeSinceLastChoice < 300000) { // 5 minutes
          weight *= 1.5;
        }
      }
      
      weightedUsers.push({ username, weight });
    }
    
    return weightedUsers;
  }

  /**
   * Enhanced ripple effect calculation with sophisticated algorithms
   */
  private async calculateRippleEffectsEnhanced(
    originalEffects: StateChange, 
    affectedUsers: string[],
    creatorState: UserRealityState,
    subreddit: string
  ): Promise<RippleEffect[]> {
    const rippleEffects: RippleEffect[] = [];
    
    for (const username of affectedUsers) {
      const targetState = await redisManager.getUserState(subreddit, username);
      
      // Calculate base magnitude (0.1 to 0.3)
      let magnitude = Math.random() * (GAME_CONSTANTS.RIPPLE_MAGNITUDE.max - GAME_CONSTANTS.RIPPLE_MAGNITUDE.min) + GAME_CONSTANTS.RIPPLE_MAGNITUDE.min;
      
      // Adjust magnitude based on state compatibility
      if (targetState) {
        // Stronger effects on users with opposite states
        const stateDifference = Math.abs(creatorState.temperature - targetState.temperature) +
                               Math.abs(creatorState.energy - targetState.energy) +
                               Math.abs(creatorState.inspiration - targetState.inspiration);
        
        magnitude *= (1.0 + stateDifference * 0.3);
        magnitude = Math.min(magnitude, GAME_CONSTANTS.RIPPLE_MAGNITUDE.max);
      }
      
      // Apply magnitude with directional influence
      const stateChanges: StateChange = this.calculateDirectionalRipple(
        originalEffects, 
        magnitude, 
        creatorState, 
        targetState
      );
      
      rippleEffects.push({
        targetUser: username,
        stateChanges,
        magnitude
      });
    }
    
    return rippleEffects;
  }

  /**
   * Calculate directional ripple effects based on user states
   */
  private calculateDirectionalRipple(
    originalEffects: StateChange,
    magnitude: number,
    creatorState: UserRealityState,
    targetState: UserRealityState | null
  ): StateChange {
    // Base ripple with randomness
    const baseRipple = {
      temperature: originalEffects.temperature * magnitude * (0.7 + Math.random() * 0.6),
      energy: originalEffects.energy * magnitude * (0.7 + Math.random() * 0.6),
      inspiration: originalEffects.inspiration * magnitude * (0.7 + Math.random() * 0.6)
    };
    
    // If we have target state, add directional influence
    if (targetState) {
      // Resonance effect - similar states amplify, opposite states moderate
      const tempResonance = 1.0 - Math.abs(creatorState.temperature - targetState.temperature) * 0.3;
      const energyResonance = 1.0 - Math.abs(creatorState.energy - targetState.energy) * 0.3;
      const inspirationResonance = 1.0 - Math.abs(creatorState.inspiration - targetState.inspiration) * 0.3;
      
      baseRipple.temperature *= tempResonance;
      baseRipple.energy *= energyResonance;
      baseRipple.inspiration *= inspirationResonance;
    }
    
    // Ensure ripple effects stay within bounds
    return {
      temperature: this.clampValue(baseRipple.temperature, -GAME_CONSTANTS.RIPPLE_MAGNITUDE.max, GAME_CONSTANTS.RIPPLE_MAGNITUDE.max),
      energy: this.clampValue(baseRipple.energy, -GAME_CONSTANTS.RIPPLE_MAGNITUDE.max, GAME_CONSTANTS.RIPPLE_MAGNITUDE.max),
      inspiration: this.clampValue(baseRipple.inspiration, -GAME_CONSTANTS.RIPPLE_MAGNITUDE.max, GAME_CONSTANTS.RIPPLE_MAGNITUDE.max)
    };
  }

  /**
   * Enhanced ripple effect application with transaction-like behavior
   */
  private async applyRippleEffectsEnhanced(subreddit: string, rippleEffects: RippleEffect[]): Promise<void> {
    const failedApplications: string[] = [];
    
    // Apply ripple effects with enhanced error handling
    for (const ripple of rippleEffects) {
      try {
        const userState = await this.getUserStateOrCreate(ripple.targetUser, subreddit);
        const updatedState = this.applyStateChangesEnhanced(userState, ripple.stateChanges);
        
        // Update visual state
        updatedState.colorFilter = this.getColorFilter(updatedState.temperature);
        updatedState.particleDensity = this.getParticleDensity(updatedState.energy);
        updatedState.backgroundShift = this.getBackgroundShift(updatedState.inspiration);
        
        // Save updated state
        await redisManager.setUserState(subreddit, ripple.targetUser, updatedState);
        
        console.log(`Applied ripple effect to ${ripple.targetUser}: temp=${ripple.stateChanges.temperature.toFixed(3)}, energy=${ripple.stateChanges.energy.toFixed(3)}, inspiration=${ripple.stateChanges.inspiration.toFixed(3)}`);
        
      } catch (error) {
        console.error(`Failed to apply ripple effect to user ${ripple.targetUser}:`, error);
        failedApplications.push(ripple.targetUser);
        // Continue with other users even if one fails
      }
    }
    
    // Log summary of ripple application
    const successCount = rippleEffects.length - failedApplications.length;
    console.log(`Ripple effects applied: ${successCount}/${rippleEffects.length} successful`);
    
    if (failedApplications.length > 0) {
      console.warn(`Failed to apply ripple effects to users: ${failedApplications.join(', ')}`);
    }
  }

  /**
   * Create and store butterfly effect record
   */
  private async createButterflyRecord(
    username: string,
    subreddit: string,
    choice: 'A' | 'B',
    choiceOption: ChoiceOption,
    affectedUsers: string[],
    rippleEffects: RippleEffect[]
  ): Promise<ButterflyEffect> {
    const butterfly: ButterflyEffect = {
      id: generateUniqueId(),
      creator: username,
      subreddit,
      choice,
      choiceType: choiceOption.type,
      timestamp: Date.now(),
      energy: GAME_CONSTANTS.BUTTERFLY_ENERGY.initial,
      affectedUsers: affectedUsers,
      rippleChain: rippleEffects
    };

    // Save butterfly effect to Redis
    await redisManager.createButterflyEffect(butterfly);
    
    console.log(`Created butterfly effect ${butterfly.id}: ${username} chose ${choice} (${choiceOption.type}), affecting ${affectedUsers.length} users`);
    
    return butterfly;
  }

  /**
   * Update community statistics after butterfly effect
   */
  private async updateCommunityStatistics(subreddit: string, _butterfly: ButterflyEffect): Promise<void> {
    try {
      // Get current community stats
      let communityStats = await redisManager.getCommunityStats(subreddit);
      
      if (!communityStats) {
        // Initialize community stats if they don't exist
        communityStats = {
          totalUsers: 1,
          avgTemperature: 0.0,
          avgEnergy: 0.0,
          avgInspiration: 0.0,
          activeButterflies: 1,
          dailyChoices: 1
        };
      } else {
        // Update stats
        communityStats.activeButterflies += 1;
        communityStats.dailyChoices += 1;
      }
      
      // Recalculate community averages (this could be optimized with incremental updates)
      const activeUsers = await redisManager.getActiveUsers(subreddit);
      if (activeUsers.length > 0) {
        let totalTemp = 0, totalEnergy = 0, totalInspiration = 0;
        let validUsers = 0;

        for (const username of activeUsers) {
          const userState = await redisManager.getUserState(subreddit, username);
          if (userState) {
            totalTemp += userState.temperature;
            totalEnergy += userState.energy;
            totalInspiration += userState.inspiration;
            validUsers++;
          }
        }

        if (validUsers > 0) {
          communityStats.totalUsers = validUsers;
          communityStats.avgTemperature = totalTemp / validUsers;
          communityStats.avgEnergy = totalEnergy / validUsers;
          communityStats.avgInspiration = totalInspiration / validUsers;
        }
      }
      
      // Save updated community stats
      await redisManager.setCommunityStats(subreddit, communityStats);
      
    } catch (error) {
      console.error(`Failed to update community statistics for ${subreddit}:`, error);
      // Don't throw error as this is not critical for the choice processing
    }
  }
}

export const butterflyEngine = ButterflyEngine.getInstance();