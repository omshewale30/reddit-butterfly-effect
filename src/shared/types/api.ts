// Core Game Data Models
export interface UserRealityState {
  username: string;
  subreddit: string;
  
  // Core state values (-1.0 to +1.0)
  temperature: number;  // Affects color temperature of world
  energy: number;       // Affects brightness and particle density
  inspiration: number;  // Affects available choice types
  
  // Metadata
  choicesRemaining: number; // 0-3 daily choices
  lastChoiceTime: number;
  totalButterfliesCreated: number;
  
  // Visual state
  colorFilter: string;     // 'warm', 'cool', 'neutral'
  particleDensity: number; // 0.1 to 2.0
  backgroundShift: number; // -0.5 to +0.5
}

export interface ButterflyEffect {
  id: string;
  creator: string;
  subreddit: string;
  choice: 'A' | 'B';
  choiceType: string; // 'warmth_cold', 'light_dark', etc.
  timestamp: number;
  energy: number; // 0-100, decays over time
  affectedUsers: string[];
  rippleChain: RippleEffect[];
}

export interface RippleEffect {
  targetUser: string;
  stateChanges: {
    temperature: number; // -0.3 to +0.3
    energy: number;      // -0.3 to +0.3
    inspiration: number; // -0.3 to +0.3
  };
  magnitude: number; // 0.1 to 1.0
}

export interface ChoiceOption {
  id: string;
  type: string; // 'temperature', 'energy', 'inspiration'
  optionA: {
    text: string;
    description: string;
    effects: StateChange;
    visualHint: string; // Color or icon hint
  };
  optionB: {
    text: string;
    description: string;
    effects: StateChange;
    visualHint: string;
  };
  unlockConditions?: {
    minTemperature?: number;
    minEnergy?: number;
    minInspiration?: number;
    communityThreshold?: number;
  };
}

export interface StateChange {
  temperature: number;
  energy: number;
  inspiration: number;
}

export interface CommunityStats {
  totalUsers: number;
  avgTemperature: number;
  avgEnergy: number;
  avgInspiration: number;
  activeButterflies: number;
  dailyChoices: number;
}

export interface CommunityPattern {
  type: 'temperature_spike' | 'energy_wave' | 'inspiration_bloom' | 'synchronized_choice';
  strength: number; // 0.1 to 1.0
  participants: string[];
  duration: number; // milliseconds
  description: string;
  effects?: {
    unlockChoices?: string[];
    communityBonus?: StateChange;
    mysteryProgress?: string;
  };
}

// API Response Types
export interface GameStateResponse {
  type: "game_state";
  userState: UserRealityState;
  availableChoice: ChoiceOption | null;
  communityStats: CommunityStats;
  recentButterflies: ButterflyEffect[];
}

export interface ChoiceResponse {
  type: "choice_made";
  butterfly: ButterflyEffect;
  affectedUsers: string[];
  newUserState: UserRealityState;
  narrative?: string;
}

export interface CommunityResponse {
  type: "community_update";
  stats: CommunityStats;
  patterns: CommunityPattern[];
  recentButterflies: ButterflyEffect[];
}
