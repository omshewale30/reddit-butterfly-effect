import { UserRealityState, ButterflyEffect, ChoiceOption, StateChange } from "../../shared/types/api.js";
import { GAME_CONSTANTS } from "../../shared/types/game.js";

/**
 * Validation utilities for game data models
 */

/**
 * Validate UserRealityState object
 */
export function validateUserRealityState(state: any): state is UserRealityState {
  if (!state || typeof state !== 'object') {
    return false;
  }

  // Check required string fields
  if (typeof state.username !== 'string' || state.username.length === 0) {
    return false;
  }
  
  if (typeof state.subreddit !== 'string' || state.subreddit.length === 0) {
    return false;
  }

  // Check numeric fields are within bounds
  const numericFields = ['temperature', 'energy', 'inspiration'];
  for (const field of numericFields) {
    if (typeof state[field] !== 'number' || 
        state[field] < GAME_CONSTANTS.STATE_BOUNDS.min || 
        state[field] > GAME_CONSTANTS.STATE_BOUNDS.max) {
      return false;
    }
  }

  // Check choices remaining
  if (typeof state.choicesRemaining !== 'number' || 
      state.choicesRemaining < 0 || 
      state.choicesRemaining > GAME_CONSTANTS.DAILY_CHOICES) {
    return false;
  }

  // Check timestamps
  if (typeof state.lastChoiceTime !== 'number' || state.lastChoiceTime < 0) {
    return false;
  }

  if (typeof state.totalButterfliesCreated !== 'number' || state.totalButterfliesCreated < 0) {
    return false;
  }

  // Check visual state
  if (typeof state.colorFilter !== 'string' || 
      !['warm', 'cool', 'neutral'].includes(state.colorFilter)) {
    return false;
  }

  if (typeof state.particleDensity !== 'number' || 
      state.particleDensity < 0.1 || 
      state.particleDensity > 2.0) {
    return false;
  }

  if (typeof state.backgroundShift !== 'number' || 
      state.backgroundShift < -0.5 || 
      state.backgroundShift > 0.5) {
    return false;
  }

  return true;
}

/**
 * Validate ButterflyEffect object
 */
export function validateButterflyEffect(butterfly: any): butterfly is ButterflyEffect {
  if (!butterfly || typeof butterfly !== 'object') {
    return false;
  }

  // Check required string fields
  if (typeof butterfly.id !== 'string' || butterfly.id.length === 0) {
    return false;
  }

  if (typeof butterfly.creator !== 'string' || butterfly.creator.length === 0) {
    return false;
  }

  if (typeof butterfly.subreddit !== 'string' || butterfly.subreddit.length === 0) {
    return false;
  }

  if (typeof butterfly.choiceType !== 'string' || butterfly.choiceType.length === 0) {
    return false;
  }

  // Check choice
  if (butterfly.choice !== 'A' && butterfly.choice !== 'B') {
    return false;
  }

  // Check numeric fields
  if (typeof butterfly.timestamp !== 'number' || butterfly.timestamp <= 0) {
    return false;
  }

  if (typeof butterfly.energy !== 'number' || 
      butterfly.energy < 0 || 
      butterfly.energy > GAME_CONSTANTS.BUTTERFLY_ENERGY.initial) {
    return false;
  }

  // Check arrays
  if (!Array.isArray(butterfly.affectedUsers)) {
    return false;
  }

  if (!Array.isArray(butterfly.rippleChain)) {
    return false;
  }

  // Validate ripple chain
  for (const ripple of butterfly.rippleChain) {
    if (!validateRippleEffect(ripple)) {
      return false;
    }
  }

  return true;
}

/**
 * Validate RippleEffect object
 */
export function validateRippleEffect(ripple: any): boolean {
  if (!ripple || typeof ripple !== 'object') {
    return false;
  }

  if (typeof ripple.targetUser !== 'string' || ripple.targetUser.length === 0) {
    return false;
  }

  if (typeof ripple.magnitude !== 'number' || 
      ripple.magnitude < GAME_CONSTANTS.RIPPLE_MAGNITUDE.min || 
      ripple.magnitude > GAME_CONSTANTS.RIPPLE_MAGNITUDE.max) {
    return false;
  }

  return validateStateChange(ripple.stateChanges);
}

/**
 * Validate StateChange object
 */
export function validateStateChange(change: any): change is StateChange {
  if (!change || typeof change !== 'object') {
    return false;
  }

  const fields = ['temperature', 'energy', 'inspiration'];
  for (const field of fields) {
    if (typeof change[field] !== 'number') {
      return false;
    }
    
    // State changes should be reasonable (not extreme)
    if (Math.abs(change[field]) > 1.0) {
      return false;
    }
  }

  return true;
}

/**
 * Validate ChoiceOption object
 */
export function validateChoiceOption(choice: any): choice is ChoiceOption {
  if (!choice || typeof choice !== 'object') {
    return false;
  }

  // Check required fields
  if (typeof choice.id !== 'string' || choice.id.length === 0) {
    return false;
  }

  if (typeof choice.type !== 'string' || choice.type.length === 0) {
    return false;
  }

  // Validate options A and B
  if (!validateChoiceOptionDetails(choice.optionA) || 
      !validateChoiceOptionDetails(choice.optionB)) {
    return false;
  }

  // Validate unlock conditions if present
  if (choice.unlockConditions && !validateUnlockConditions(choice.unlockConditions)) {
    return false;
  }

  return true;
}

/**
 * Validate individual choice option details
 */
function validateChoiceOptionDetails(option: any): boolean {
  if (!option || typeof option !== 'object') {
    return false;
  }

  if (typeof option.text !== 'string' || option.text.length === 0) {
    return false;
  }

  if (typeof option.description !== 'string' || option.description.length === 0) {
    return false;
  }

  if (typeof option.visualHint !== 'string' || option.visualHint.length === 0) {
    return false;
  }

  return validateStateChange(option.effects);
}

/**
 * Validate unlock conditions
 */
function validateUnlockConditions(conditions: any): boolean {
  if (!conditions || typeof conditions !== 'object') {
    return false;
  }

  const numericFields = ['minTemperature', 'minEnergy', 'minInspiration', 'communityThreshold'];
  
  for (const field of numericFields) {
    if (conditions[field] !== undefined && typeof conditions[field] !== 'number') {
      return false;
    }
  }

  return true;
}

/**
 * Sanitize and validate user input for API endpoints
 */
export function sanitizeAndValidateInput(input: {
  username?: string;
  subreddit?: string;
  choice?: string;
  choiceId?: string;
}): {
  username?: string;
  subreddit?: string;
  choice?: 'A' | 'B';
  choiceId?: string;
  errors: string[];
} {
  const errors: string[] = [];
  const result: any = {};

  // Validate username
  if (input.username !== undefined) {
    if (typeof input.username !== 'string') {
      errors.push('Username must be a string');
    } else if (input.username.length === 0) {
      errors.push('Username cannot be empty');
    } else if (input.username.length > 50) {
      errors.push('Username too long (max 50 characters)');
    } else if (!/^[a-zA-Z0-9_-]+$/.test(input.username)) {
      errors.push('Username contains invalid characters');
    } else {
      result.username = input.username;
    }
  }

  // Validate subreddit
  if (input.subreddit !== undefined) {
    if (typeof input.subreddit !== 'string') {
      errors.push('Subreddit must be a string');
    } else if (input.subreddit.length === 0) {
      errors.push('Subreddit cannot be empty');
    } else {
      // Remove r/ prefix if present
      let subreddit = input.subreddit.replace(/^r\//, '');
      
      if (subreddit.length === 0) {
        errors.push('Subreddit name cannot be empty');
      } else if (subreddit.length > 50) {
        errors.push('Subreddit name too long (max 50 characters)');
      } else if (!/^[a-zA-Z0-9_]+$/.test(subreddit)) {
        errors.push('Subreddit name contains invalid characters');
      } else {
        result.subreddit = subreddit;
      }
    }
  }

  // Validate choice
  if (input.choice !== undefined) {
    if (input.choice !== 'A' && input.choice !== 'B') {
      errors.push('Choice must be "A" or "B"');
    } else {
      result.choice = input.choice;
    }
  }

  // Validate choice ID
  if (input.choiceId !== undefined) {
    if (typeof input.choiceId !== 'string') {
      errors.push('Choice ID must be a string');
    } else if (input.choiceId.length === 0) {
      errors.push('Choice ID cannot be empty');
    } else if (input.choiceId.length > 100) {
      errors.push('Choice ID too long (max 100 characters)');
    } else if (!/^[a-zA-Z0-9_]+$/.test(input.choiceId)) {
      errors.push('Choice ID contains invalid characters');
    } else {
      result.choiceId = input.choiceId;
    }
  }

  return { ...result, errors };
}