import { ChoiceOption, StateChange } from '../types/api.js';

/**
 * Enhanced Choice Generation System
 * Provides dynamic, contextual choices based on user state and community conditions
 */

// Choice Templates for Dynamic Generation
export const CHOICE_TEMPLATES: Record<string, ChoiceOption> = {
  warmth_cold_basic: {
    id: 'warmth_cold_basic',
    type: 'temperature',
    optionA: {
      text: 'Embrace the Warmth',
      description: 'Let warmth flow through your world',
      effects: { temperature: 0.3, energy: 0.1, inspiration: 0.0 },
      visualHint: '#FF6B6B'
    },
    optionB: {
      text: 'Seek the Cool',
      description: 'Find peace in cooler spaces',
      effects: { temperature: -0.3, energy: 0.0, inspiration: 0.1 },
      visualHint: '#4A90E2'
    }
  },

  light_dark_basic: {
    id: 'light_dark_basic',
    type: 'energy',
    optionA: {
      text: 'Kindle the Light',
      description: 'Brighten your surroundings',
      effects: { temperature: 0.1, energy: 0.3, inspiration: 0.0 },
      visualHint: '#FFD700'
    },
    optionB: {
      text: 'Embrace the Dim',
      description: 'Find comfort in gentle shadows',
      effects: { temperature: 0.0, energy: -0.3, inspiration: 0.1 },
      visualHint: '#4B0082'
    }
  },

  growth_rest_basic: {
    id: 'growth_rest_basic',
    type: 'inspiration',
    optionA: {
      text: 'Reach and Grow',
      description: 'Stretch toward new possibilities',
      effects: { temperature: 0.0, energy: 0.1, inspiration: 0.3 },
      visualHint: '#32CD32'
    },
    optionB: {
      text: 'Rest and Reflect',
      description: 'Take time to contemplate',
      effects: { temperature: 0.1, energy: -0.1, inspiration: -0.2 },
      visualHint: '#8B4513'
    }
  },

  connect_solitude_basic: {
    id: 'connect_solitude_basic',
    type: 'inspiration',
    optionA: {
      text: 'Reach Out',
      description: 'Connect with others around you',
      effects: { temperature: 0.2, energy: 0.1, inspiration: 0.1 },
      visualHint: '#FF69B4'
    },
    optionB: {
      text: 'Turn Inward',
      description: 'Find strength in solitude',
      effects: { temperature: -0.1, energy: -0.1, inspiration: 0.2 },
      visualHint: '#9370DB'
    }
  },

  create_preserve_basic: {
    id: 'create_preserve_basic',
    type: 'inspiration',
    optionA: {
      text: 'Create Something New',
      description: 'Bring forth fresh ideas',
      effects: { temperature: 0.1, energy: 0.2, inspiration: 0.2 },
      visualHint: '#FF4500'
    },
    optionB: {
      text: 'Preserve What Is',
      description: 'Honor existing beauty',
      effects: { temperature: 0.0, energy: -0.1, inspiration: 0.1 },
      visualHint: '#2E8B57'
    }
  },

  // Advanced choices (unlocked by community progress)
  warmth_cold_advanced: {
    id: 'warmth_cold_advanced',
    type: 'temperature',
    optionA: {
      text: 'Ignite the Fire Within',
      description: 'Become a beacon of warmth for others',
      effects: { temperature: 0.4, energy: 0.2, inspiration: 0.1 },
      visualHint: '#DC143C'
    },
    optionB: {
      text: 'Channel the Arctic Wind',
      description: 'Bring clarity through coolness',
      effects: { temperature: -0.4, energy: 0.1, inspiration: 0.2 },
      visualHint: '#00CED1'
    },
    unlockConditions: {
      minTemperature: 0.5,
      communityThreshold: 10
    }
  },

  light_dark_advanced: {
    id: 'light_dark_advanced',
    type: 'energy',
    optionA: {
      text: 'Become the Sun',
      description: 'Radiate energy to illuminate all',
      effects: { temperature: 0.2, energy: 0.4, inspiration: 0.1 },
      visualHint: '#FFA500'
    },
    optionB: {
      text: 'Embrace the Void',
      description: 'Find power in the depths of darkness',
      effects: { temperature: -0.1, energy: -0.4, inspiration: 0.3 },
      visualHint: '#191970'
    },
    unlockConditions: {
      minEnergy: 0.5,
      communityThreshold: 15
    }
  },

  transcendence: {
    id: 'transcendence',
    type: 'inspiration',
    optionA: {
      text: 'Ascend Beyond',
      description: 'Transcend current limitations',
      effects: { temperature: 0.2, energy: 0.2, inspiration: 0.4 },
      visualHint: '#FFD700'
    },
    optionB: {
      text: 'Dive Deep Within',
      description: 'Explore the depths of inner space',
      effects: { temperature: -0.1, energy: -0.2, inspiration: 0.5 },
      visualHint: '#4B0082'
    },
    unlockConditions: {
      minInspiration: 0.7,
      communityThreshold: 20
    }
  },

  // Contextual choices based on extreme states
  extreme_heat: {
    id: 'extreme_heat',
    type: 'temperature',
    optionA: {
      text: 'Burn Brighter',
      description: 'Let the fire consume all doubts',
      effects: { temperature: 0.2, energy: 0.3, inspiration: -0.1 },
      visualHint: '#FF0000'
    },
    optionB: {
      text: 'Cool the Flames',
      description: 'Find balance in the heat',
      effects: { temperature: -0.4, energy: -0.1, inspiration: 0.2 },
      visualHint: '#87CEEB'
    },
    unlockConditions: {
      minTemperature: 0.7
    }
  },

  extreme_cold: {
    id: 'extreme_cold',
    type: 'temperature',
    optionA: {
      text: 'Embrace the Frost',
      description: 'Let clarity crystallize in the cold',
      effects: { temperature: -0.2, energy: -0.1, inspiration: 0.3 },
      visualHint: '#B0E0E6'
    },
    optionB: {
      text: 'Seek Warmth',
      description: 'Find comfort and connection',
      effects: { temperature: 0.4, energy: 0.2, inspiration: 0.0 },
      visualHint: '#FFA500'
    },
    unlockConditions: {
      minTemperature: -0.7
    }
  },

  high_energy: {
    id: 'high_energy',
    type: 'energy',
    optionA: {
      text: 'Channel the Power',
      description: 'Direct this energy toward creation',
      effects: { temperature: 0.1, energy: 0.1, inspiration: 0.3 },
      visualHint: '#FFFF00'
    },
    optionB: {
      text: 'Release and Flow',
      description: 'Let the energy ripple outward',
      effects: { temperature: 0.2, energy: -0.2, inspiration: 0.1 },
      visualHint: '#00FF00'
    },
    unlockConditions: {
      minEnergy: 0.7
    }
  },

  low_energy: {
    id: 'low_energy',
    type: 'energy',
    optionA: {
      text: 'Rest and Recharge',
      description: 'Gather strength in stillness',
      effects: { temperature: -0.1, energy: 0.4, inspiration: -0.1 },
      visualHint: '#800080'
    },
    optionB: {
      text: 'Push Through',
      description: 'Find energy in determination',
      effects: { temperature: 0.2, energy: 0.2, inspiration: 0.1 },
      visualHint: '#FF6347'
    },
    unlockConditions: {
      minEnergy: -0.7
    }
  },

  // Balanced state choices
  harmony_basic: {
    id: 'harmony_basic',
    type: 'inspiration',
    optionA: {
      text: 'Maintain Balance',
      description: 'Preserve the harmony you\'ve found',
      effects: { temperature: 0.0, energy: 0.0, inspiration: 0.1 },
      visualHint: '#98FB98'
    },
    optionB: {
      text: 'Stir the Waters',
      description: 'Create gentle ripples of change',
      effects: { temperature: 0.1, energy: 0.1, inspiration: 0.2 },
      visualHint: '#20B2AA'
    }
  },

  // Community-influenced choices
  community_small: {
    id: 'community_small',
    type: 'inspiration',
    optionA: {
      text: 'Be the Pioneer',
      description: 'Lead by example in this growing community',
      effects: { temperature: 0.1, energy: 0.2, inspiration: 0.3 },
      visualHint: '#DAA520'
    },
    optionB: {
      text: 'Nurture Growth',
      description: 'Create a welcoming space for others',
      effects: { temperature: 0.2, energy: 0.1, inspiration: 0.1 },
      visualHint: '#228B22'
    },
    unlockConditions: {
      communityThreshold: 3
    }
  },

  community_large: {
    id: 'community_large',
    type: 'inspiration',
    optionA: {
      text: 'Stand Out',
      description: 'Make your unique voice heard',
      effects: { temperature: 0.2, energy: 0.3, inspiration: 0.2 },
      visualHint: '#FF1493'
    },
    optionB: {
      text: 'Flow with the Crowd',
      description: 'Find strength in collective harmony',
      effects: { temperature: 0.1, energy: 0.0, inspiration: 0.2 },
      visualHint: '#4169E1'
    },
    unlockConditions: {
      communityThreshold: 25
    }
  },

  // Time-based contextual choices
  morning_energy: {
    id: 'morning_energy',
    type: 'energy',
    optionA: {
      text: 'Greet the Dawn',
      description: 'Embrace the fresh start of a new day',
      effects: { temperature: 0.2, energy: 0.3, inspiration: 0.1 },
      visualHint: '#FFE4B5'
    },
    optionB: {
      text: 'Ease into Awakening',
      description: 'Let consciousness slowly unfold',
      effects: { temperature: 0.0, energy: 0.1, inspiration: 0.2 },
      visualHint: '#DDA0DD'
    }
  },

  evening_reflection: {
    id: 'evening_reflection',
    type: 'inspiration',
    optionA: {
      text: 'Reflect on the Day',
      description: 'Gather wisdom from today\'s experiences',
      effects: { temperature: -0.1, energy: -0.1, inspiration: 0.3 },
      visualHint: '#483D8B'
    },
    optionB: {
      text: 'Dream Forward',
      description: 'Envision tomorrow\'s possibilities',
      effects: { temperature: 0.1, energy: 0.0, inspiration: 0.2 },
      visualHint: '#9932CC'
    }
  },

  // Seasonal/mood-based choices
  renewal: {
    id: 'renewal',
    type: 'inspiration',
    optionA: {
      text: 'Shed the Old',
      description: 'Release what no longer serves',
      effects: { temperature: 0.0, energy: -0.2, inspiration: 0.3 },
      visualHint: '#8FBC8F'
    },
    optionB: {
      text: 'Build Upon Foundation',
      description: 'Strengthen what already exists',
      effects: { temperature: 0.1, energy: 0.1, inspiration: 0.1 },
      visualHint: '#CD853F'
    }
  }
};

/**
 * Enhanced choice availability system with contextual logic
 */
export function getAvailableChoices(
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number,
  timeContext?: 'morning' | 'afternoon' | 'evening' | 'night'
): ChoiceOption[] {
  const available: ChoiceOption[] = [];

  // Always include basic choices as fallback
  const basicChoices = [
    CHOICE_TEMPLATES.warmth_cold_basic,
    CHOICE_TEMPLATES.light_dark_basic,
    CHOICE_TEMPLATES.growth_rest_basic,
    CHOICE_TEMPLATES.connect_solitude_basic,
    CHOICE_TEMPLATES.create_preserve_basic
  ];

  // Add contextual choices based on user state
  const contextualChoices = getContextualChoices(temperature, energy, inspiration, communitySize, timeContext);
  
  // Add advanced choices if conditions are met
  const advancedChoices = getAdvancedChoices(temperature, energy, inspiration, communitySize);
  
  // Combine all available choices
  available.push(...basicChoices, ...contextualChoices, ...advancedChoices);
  
  // Remove duplicates
  const uniqueChoices = available.filter((choice, index, self) => 
    index === self.findIndex(c => c.id === choice.id)
  );

  return uniqueChoices;
}

/**
 * Get contextual choices based on current user state
 */
function getContextualChoices(
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number,
  timeContext?: string
): ChoiceOption[] {
  const contextual: ChoiceOption[] = [];

  // Extreme state choices
  if (temperature >= 0.7) contextual.push(CHOICE_TEMPLATES.extreme_heat);
  if (temperature <= -0.7) contextual.push(CHOICE_TEMPLATES.extreme_cold);
  if (energy >= 0.7) contextual.push(CHOICE_TEMPLATES.high_energy);
  if (energy <= -0.7) contextual.push(CHOICE_TEMPLATES.low_energy);

  // Balanced state choices
  if (Math.abs(temperature) < 0.3 && Math.abs(energy) < 0.3 && Math.abs(inspiration) < 0.3) {
    contextual.push(CHOICE_TEMPLATES.harmony_basic);
  }

  // Community size-based choices
  if (communitySize >= 3 && communitySize < 15) {
    contextual.push(CHOICE_TEMPLATES.community_small);
  }
  if (communitySize >= 25) {
    contextual.push(CHOICE_TEMPLATES.community_large);
  }

  // Time-based choices
  if (timeContext === 'morning') {
    contextual.push(CHOICE_TEMPLATES.morning_energy);
  }
  if (timeContext === 'evening' || timeContext === 'night') {
    contextual.push(CHOICE_TEMPLATES.evening_reflection);
  }

  // Mood-based choices
  if (inspiration < 0.2 && energy < 0.2) {
    contextual.push(CHOICE_TEMPLATES.renewal);
  }

  return contextual;
}

/**
 * Get advanced choices if unlock conditions are met
 */
function getAdvancedChoices(
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number
): ChoiceOption[] {
  const advanced: ChoiceOption[] = [];

  // Check unlock conditions for all advanced choices
  Object.values(CHOICE_TEMPLATES).forEach(choice => {
    if (choice.unlockConditions) {
      const { 
        minTemperature = -2, 
        minEnergy = -2, 
        minInspiration = -2, 
        communityThreshold = 0 
      } = choice.unlockConditions;
      
      if (
        temperature >= minTemperature &&
        energy >= minEnergy &&
        inspiration >= minInspiration &&
        communitySize >= communityThreshold
      ) {
        advanced.push(choice);
      }
    }
  });

  return advanced;
}

/**
 * Enhanced weighted choice selection with sophisticated algorithms
 */
export function selectWeightedChoice(
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number,
  preferences?: ChoicePreferences
): ChoiceOption {
  const timeContext = getCurrentTimeContext();
  const available = getAvailableChoices(temperature, energy, inspiration, communitySize, timeContext);
  
  // Calculate weights using multiple factors
  const weightedChoices = available.map(choice => ({
    choice,
    weight: calculateChoiceWeight(choice, temperature, energy, inspiration, communitySize, preferences)
  }));

  // Sort by weight (highest first) for better selection
  weightedChoices.sort((a, b) => b.weight - a.weight);

  // Use weighted random selection with bias toward higher weights
  return selectFromWeightedChoices(weightedChoices);
}

/**
 * Calculate sophisticated weight for a choice based on multiple factors
 */
function calculateChoiceWeight(
  choice: ChoiceOption,
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number,
  preferences?: ChoicePreferences
): number {
  let weight = 1.0;

  // Base weight adjustments based on state relevance
  weight += calculateStateRelevanceWeight(choice, temperature, energy, inspiration);
  
  // Community context weight
  weight += calculateCommunityWeight(choice, communitySize);
  
  // Advanced choice bonus
  if (choice.unlockConditions) {
    weight += 0.4; // Higher bonus for advanced choices
  }
  
  // Contextual choice bonus
  weight += calculateContextualWeight(choice, temperature, energy, inspiration);
  
  // User preference adjustments
  if (preferences) {
    weight += calculatePreferenceWeight(choice, preferences);
  }
  
  // Variety bonus (prefer choices that create diverse effects)
  weight += calculateVarietyWeight(choice);

  return Math.max(0.1, weight); // Ensure minimum weight
}

/**
 * Calculate weight based on how relevant the choice is to current state
 */
function calculateStateRelevanceWeight(
  choice: ChoiceOption,
  temperature: number,
  energy: number,
  inspiration: number
): number {
  let relevanceWeight = 0;

  // Prefer choices that address extreme states
  if (choice.type === 'temperature') {
    if (Math.abs(temperature) > 0.6) relevanceWeight += 0.8; // High relevance for extreme temps
    else if (Math.abs(temperature) < 0.3) relevanceWeight += 0.4; // Moderate for balanced
  }
  
  if (choice.type === 'energy') {
    if (Math.abs(energy) > 0.6) relevanceWeight += 0.8;
    else if (Math.abs(energy) < 0.3) relevanceWeight += 0.4;
  }
  
  if (choice.type === 'inspiration') {
    if (Math.abs(inspiration) > 0.6) relevanceWeight += 0.8;
    else if (Math.abs(inspiration) < 0.3) relevanceWeight += 0.4;
  }

  // Bonus for choices that provide balance
  const stateImbalance = Math.abs(temperature) + Math.abs(energy) + Math.abs(inspiration);
  if (stateImbalance > 1.5) {
    // Look for choices that might provide balance
    const balancingPotential = calculateBalancingPotential(choice, temperature, energy, inspiration);
    relevanceWeight += balancingPotential * 0.5;
  }

  return relevanceWeight;
}

/**
 * Calculate how much a choice might help balance extreme states
 */
function calculateBalancingPotential(
  choice: ChoiceOption,
  temperature: number,
  energy: number,
  inspiration: number
): number {
  let balancing = 0;

  // Check if choice effects would move extreme values toward center
  if (temperature > 0.5 && (choice.optionA.effects.temperature < 0 || choice.optionB.effects.temperature < 0)) {
    balancing += 0.3;
  }
  if (temperature < -0.5 && (choice.optionA.effects.temperature > 0 || choice.optionB.effects.temperature > 0)) {
    balancing += 0.3;
  }
  
  if (energy > 0.5 && (choice.optionA.effects.energy < 0 || choice.optionB.effects.energy < 0)) {
    balancing += 0.3;
  }
  if (energy < -0.5 && (choice.optionA.effects.energy > 0 || choice.optionB.effects.energy > 0)) {
    balancing += 0.3;
  }
  
  if (inspiration > 0.5 && (choice.optionA.effects.inspiration < 0 || choice.optionB.effects.inspiration < 0)) {
    balancing += 0.3;
  }
  if (inspiration < -0.5 && (choice.optionA.effects.inspiration > 0 || choice.optionB.effects.inspiration > 0)) {
    balancing += 0.3;
  }

  return Math.min(balancing, 1.0);
}

/**
 * Calculate weight based on community context
 */
function calculateCommunityWeight(choice: ChoiceOption, communitySize: number): number {
  let communityWeight = 0;

  // Bonus for community-specific choices
  if (choice.id.includes('community')) {
    communityWeight += 0.6;
  }

  // Adjust based on community size
  if (communitySize < 5) {
    // Small community - prefer pioneering and nurturing choices
    if (choice.id.includes('pioneer') || choice.id.includes('nurture') || choice.id.includes('create')) {
      communityWeight += 0.4;
    }
  } else if (communitySize > 20) {
    // Large community - prefer standing out or flowing with crowd
    if (choice.id.includes('stand_out') || choice.id.includes('flow') || choice.id.includes('transcend')) {
      communityWeight += 0.4;
    }
  }

  return communityWeight;
}

/**
 * Calculate weight for contextual appropriateness
 */
function calculateContextualWeight(
  choice: ChoiceOption,
  temperature: number,
  energy: number,
  inspiration: number
): number {
  let contextWeight = 0;

  // Time-based context
  const timeContext = getCurrentTimeContext();
  if (timeContext === 'morning' && choice.id.includes('morning')) contextWeight += 0.5;
  if ((timeContext === 'evening' || timeContext === 'night') && choice.id.includes('evening')) contextWeight += 0.5;

  // State-based context
  if (choice.id.includes('extreme') && (Math.abs(temperature) > 0.6 || Math.abs(energy) > 0.6)) {
    contextWeight += 0.7;
  }
  
  if (choice.id.includes('harmony') && Math.abs(temperature) < 0.3 && Math.abs(energy) < 0.3 && Math.abs(inspiration) < 0.3) {
    contextWeight += 0.6;
  }

  return contextWeight;
}

/**
 * Calculate weight based on user preferences (if provided)
 */
function calculatePreferenceWeight(choice: ChoiceOption, preferences: ChoicePreferences): number {
  let prefWeight = 0;

  if (preferences.preferredTypes && preferences.preferredTypes.includes(choice.type)) {
    prefWeight += 0.3;
  }
  
  if (preferences.avoidTypes && preferences.avoidTypes.includes(choice.type)) {
    prefWeight -= 0.5;
  }
  
  if (preferences.preferAdvanced && choice.unlockConditions) {
    prefWeight += 0.2;
  }
  
  if (preferences.preferContextual && (choice.id.includes('extreme') || choice.id.includes('community') || choice.id.includes('morning') || choice.id.includes('evening'))) {
    prefWeight += 0.2;
  }

  return prefWeight;
}

/**
 * Calculate variety weight to encourage diverse choices
 */
function calculateVarietyWeight(choice: ChoiceOption): number {
  // This could be enhanced to track user's recent choices and prefer different types
  // For now, give slight bonus to inspiration choices as they're often most interesting
  return choice.type === 'inspiration' ? 0.1 : 0;
}

/**
 * Select from weighted choices using sophisticated algorithm
 */
function selectFromWeightedChoices(weightedChoices: Array<{ choice: ChoiceOption; weight: number }>): ChoiceOption {
  if (weightedChoices.length === 0) {
    // Fallback to basic choice
    return CHOICE_TEMPLATES.warmth_cold_basic;
  }

  // Use power-law distribution to favor higher weights more strongly
  const poweredWeights = weightedChoices.map(wc => ({
    choice: wc.choice,
    weight: Math.pow(wc.weight, 1.5) // Power factor makes higher weights much more likely
  }));

  const totalWeight = poweredWeights.reduce((sum, wc) => sum + wc.weight, 0);
  let random = Math.random() * totalWeight;

  for (const weightedChoice of poweredWeights) {
    random -= weightedChoice.weight;
    if (random <= 0) {
      return weightedChoice.choice;
    }
  }

  // Fallback to highest weighted choice
  return weightedChoices[0].choice;
}

/**
 * Get current time context for time-based choices
 */
function getCurrentTimeContext(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

/**
 * User preference interface for choice selection
 */
export interface ChoicePreferences {
  preferredTypes?: string[];
  avoidTypes?: string[];
  preferAdvanced?: boolean;
  preferContextual?: boolean;
  balanceSeeker?: boolean;
}

/**
 * Validate that a choice is appropriate for the user's current state
 */
export function validateChoiceForUser(
  choice: ChoiceOption,
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number
): { valid: boolean; reason?: string } {
  // Check unlock conditions
  if (choice.unlockConditions) {
    const { 
      minTemperature = -2, 
      minEnergy = -2, 
      minInspiration = -2, 
      communityThreshold = 0 
    } = choice.unlockConditions;
    
    if (temperature < minTemperature) {
      return { valid: false, reason: `Requires temperature ≥ ${minTemperature}` };
    }
    if (energy < minEnergy) {
      return { valid: false, reason: `Requires energy ≥ ${minEnergy}` };
    }
    if (inspiration < minInspiration) {
      return { valid: false, reason: `Requires inspiration ≥ ${minInspiration}` };
    }
    if (communitySize < communityThreshold) {
      return { valid: false, reason: `Requires community size ≥ ${communityThreshold}` };
    }
  }

  // Check for extreme state requirements
  if (choice.id.includes('extreme_heat') && temperature < 0.7) {
    return { valid: false, reason: 'Requires extreme heat state' };
  }
  if (choice.id.includes('extreme_cold') && temperature > -0.7) {
    return { valid: false, reason: 'Requires extreme cold state' };
  }
  if (choice.id.includes('high_energy') && energy < 0.7) {
    return { valid: false, reason: 'Requires high energy state' };
  }
  if (choice.id.includes('low_energy') && energy > -0.7) {
    return { valid: false, reason: 'Requires low energy state' };
  }

  return { valid: true };
}

/**
 * Get a personalized choice recommendation with explanation
 */
export function getPersonalizedChoice(
  temperature: number,
  energy: number,
  inspiration: number,
  communitySize: number,
  preferences?: ChoicePreferences
): { choice: ChoiceOption; explanation: string } {
  const choice = selectWeightedChoice(temperature, energy, inspiration, communitySize, preferences);
  
  let explanation = `Based on your current state (temp: ${temperature.toFixed(2)}, energy: ${energy.toFixed(2)}, inspiration: ${inspiration.toFixed(2)})`;
  
  if (choice.unlockConditions) {
    explanation += ', this advanced choice has been unlocked for you';
  }
  
  if (Math.abs(temperature) > 0.6 || Math.abs(energy) > 0.6 || Math.abs(inspiration) > 0.6) {
    explanation += '. This choice can help balance your extreme state';
  }
  
  if (communitySize < 5) {
    explanation += '. As a pioneer in this small community, your choice will have significant impact';
  } else if (communitySize > 20) {
    explanation += '. In this large community, your choice adds to the rich tapestry of experiences';
  }

  return { choice, explanation };
}