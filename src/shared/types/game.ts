// Game Constants and Configuration Types

export const CHOICE_TYPES = [
  'warmth_cold',     // Red vs Blue choices
  'light_dark',      // Bright vs Dim choices  
  'growth_rest',     // Active vs Passive choices
  'connect_solitude', // Social vs Individual choices
  'create_preserve'   // Innovation vs Tradition choices
] as const;

export type ChoiceType = typeof CHOICE_TYPES[number];

export const PATTERN_THRESHOLDS = {
  temperature_spike: { minUsers: 5, minChange: 0.5, timeWindow: 300000 }, // 5 min
  energy_wave: { minUsers: 8, minChange: 0.3, timeWindow: 600000 }, // 10 min
  inspiration_bloom: { minUsers: 3, minChange: 0.7, timeWindow: 180000 }, // 3 min
  synchronized_choice: { minUsers: 10, sameChoice: true, timeWindow: 120000 } // 2 min
} as const;

export interface VisualMapping {
  temperature: {
    range: [-1, 1];
    colorTemp: [number, number, number]; // Cold → Neutral → Warm
    particleColor: [number, number, number];
  };
  energy: {
    range: [-1, 1];
    brightness: [number, number, number]; // Dim → Normal → Bright
    particleDensity: [number, number, number];
  };
  inspiration: {
    range: [-1, 1];
    particleVariety: [number, number, number]; // Simple → Mixed → Complex
    backgroundComplexity: ['simple', 'moderate', 'rich'];
  };
}

export interface ParticleConfig {
  // Ambient particles (always present)
  ambient: {
    count: number; // Based on energy level
    colors: number[]; // Based on temperature
    movement: 'gentle' | 'active' | 'chaotic'; // Based on inspiration
  };
  
  // Butterfly effect particles (when choices are made)
  butterfly: {
    duration: number; // 3 second animation
    path: 'spiral' | 'wave' | 'direct'; // Based on choice type
    colors: [number, number]; // Source and target colors
    count: number; // 5-15 based on ripple magnitude
  };
  
  // Ripple effect visualization
  ripple: {
    rings: number; // Concentric circles
    expansion: number; // Pixels
    duration: number; // 2 seconds
    opacity: number; // 0.3 → 0.0
  };
}

// Default values and bounds
export const GAME_CONSTANTS = {
  STATE_BOUNDS: {
    min: -1.0,
    max: 1.0
  },
  DAILY_CHOICES: 3,
  RIPPLE_USERS: {
    min: 2,
    max: 3
  },
  RIPPLE_MAGNITUDE: {
    min: 0.1,
    max: 0.3
  },
  BUTTERFLY_ENERGY: {
    initial: 100,
    decayRate: 0.1 // per hour
  },
  POLLING_INTERVALS: {
    personalState: 2000, // 2 seconds
    communityStats: 5000, // 5 seconds
    patterns: 10000 // 10 seconds
  }
} as const;

// Redis Key Patterns
export const REDIS_KEYS = {
  USER_STATE: (subreddit: string, username: string) => `user:${subreddit}:${username}:state`,
  USER_CHOICES: (subreddit: string, username: string, date: string) => `user:${subreddit}:${username}:choices:${date}`,
  BUTTERFLY: (butterflyId: string) => `butterfly:${butterflyId}`,
  COMMUNITY_STATS: (subreddit: string) => `community:${subreddit}:stats`,
  RECENT_BUTTERFLIES: (subreddit: string) => `butterflies:recent:${subreddit}`,
  MYSTERY_PROGRESS: (subreddit: string) => `mystery:${subreddit}:progress`,
  NARRATIVE_CACHE: (butterflyId: string) => `narrative:${butterflyId}`,
  DAILY_SUMMARY: (subreddit: string, date: string) => `narrative:daily:${subreddit}:${date}`
} as const;