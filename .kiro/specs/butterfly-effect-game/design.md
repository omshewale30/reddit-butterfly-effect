# The Butterfly Effect Game - Design Document

## Overview

The Butterfly Effect is a chaos theory-inspired community game where users make simple binary choices that create cascading effects across their subreddit community. The game uses emergent complexity from simple rules, beautiful visualizations, and AI-powered narrative generation to create a unique social experience.

**Core Philosophy:** Simple mechanics → Complex emergence → Meaningful community connections

## Architecture

### High-Level System Design

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Phaser.js     │    │   Express API    │    │   Redis Store   │
│   Client        │◄──►│   Server         │◄──►│   Game State    │
│                 │    │                  │    │                 │
│ • Choice UI     │    │ • Ripple Engine  │    │ • User States   │
│ • Visualizations│    │ • State Manager  │    │ • Butterfly     │
│ • Particle FX   │    │ • Kiro Interface │    │   Chains        │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌──────────────────┐
                       │   Kiro AI        │
                       │                  │
                       │ • Narrative Gen  │
                       │ • Pattern Detect │
                       │ • Mystery Clues  │
                       └──────────────────┘
```

### Technology Stack

- **Frontend:** Phaser.js 3.70+ for game rendering and interactions
- **Backend:** Express.js with TypeScript for API endpoints
- **Database:** Redis for real-time state management
- **AI Integration:** Kiro for narrative generation and pattern analysis
- **Deployment:** Devvit Web platform

## Components and Interfaces

### 1. Core Game Engine

#### Butterfly System (Core Engine)
```typescript
interface ButterflyEffect {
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

interface RippleEffect {
  targetUser: string;
  stateChanges: {
    temperature: number; // -0.3 to +0.3
    energy: number;      // -0.3 to +0.3
    inspiration: number; // -0.3 to +0.3
  };
  magnitude: number; // 0.1 to 1.0
}
```

#### User Reality State
```typescript
interface UserRealityState {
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
```

#### Choice Generation System
```typescript
interface ChoiceOption {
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

// Example choice types
const CHOICE_TYPES = [
  'warmth_cold',     // Red vs Blue choices
  'light_dark',      // Bright vs Dim choices  
  'growth_rest',     // Active vs Passive choices
  'connect_solitude', // Social vs Individual choices
  'create_preserve'   // Innovation vs Tradition choices
];
```

### 2. Visual System (Phaser.js)

#### Scene Architecture
```typescript
class ButterflyGameScene extends Phaser.Scene {
  // Core visual elements
  private backgroundLayer: Phaser.GameObjects.Container;
  private particleSystem: Phaser.GameObjects.Particles.ParticleEmitterManager;
  private uiLayer: Phaser.GameObjects.Container;
  private rippleEffects: Phaser.GameObjects.Graphics;
  
  // State-driven visuals
  private colorFilter: Phaser.FX.ColorMatrix;
  private ambientParticles: Phaser.GameObjects.Particles.ParticleEmitter;
  private butterflyParticles: Phaser.GameObjects.Particles.ParticleEmitter;
}
```

#### Visual State Mapping
```typescript
interface VisualMapping {
  temperature: {
    range: [-1, 1];
    colorTemp: [0x4A90E2, 0xFFFFFF, 0xFF6B6B]; // Cold → Neutral → Warm
    particleColor: [0x87CEEB, 0xFFFFFF, 0xFFB347];
  };
  energy: {
    range: [-1, 1];
    brightness: [0.3, 1.0, 1.8]; // Dim → Normal → Bright
    particleDensity: [0.1, 0.5, 2.0];
  };
  inspiration: {
    range: [-1, 1];
    particleVariety: [1, 3, 6]; // Simple → Mixed → Complex
    backgroundComplexity: ['simple', 'moderate', 'rich'];
  };
}
```

#### Particle Effects System
```typescript
interface ParticleConfig {
  // Ambient particles (always present)
  ambient: {
    count: number; // Based on energy level
    colors: number[]; // Based on temperature
    movement: 'gentle' | 'active' | 'chaotic'; // Based on inspiration
  };
  
  // Butterfly effect particles (when choices are made)
  butterfly: {
    duration: 3000; // 3 second animation
    path: 'spiral' | 'wave' | 'direct'; // Based on choice type
    colors: [number, number]; // Source and target colors
    count: 5-15; // Based on ripple magnitude
  };
  
  // Ripple effect visualization
  ripple: {
    rings: 3; // Concentric circles
    expansion: 200; // Pixels
    duration: 2000; // 2 seconds
    opacity: 0.3 → 0.0;
  };
}
```

### 3. API Design

#### Core Endpoints
```typescript
// Game state management
GET  /api/game/state/:subreddit/:username
POST /api/game/choice
GET  /api/game/choices/available/:username
GET  /api/game/community/:subreddit

// Butterfly effects
GET  /api/butterflies/recent/:subreddit
GET  /api/butterflies/user/:username
POST /api/butterflies/create

// Narrative and AI
GET  /api/narrative/daily/:subreddit
GET  /api/narrative/butterfly/:butterflyId
GET  /api/mysteries/clues/:subreddit
GET  /api/patterns/community/:subreddit
```

#### Choice Processing Flow
```typescript
async function processChoice(username: string, subreddit: string, choice: 'A' | 'B') {
  // 1. Validate user can make choice
  const userState = await getUserState(username, subreddit);
  if (userState.choicesRemaining <= 0) throw new Error('No choices remaining');
  
  // 2. Apply choice effects to user
  const choiceEffects = await getChoiceEffects(choice);
  await updateUserState(username, choiceEffects.selfEffects);
  
  // 3. Calculate ripple effects
  const affectedUsers = await selectRandomUsers(subreddit, 2, 3);
  const rippleEffects = calculateRippleEffects(choiceEffects, affectedUsers);
  
  // 4. Apply ripple effects
  await Promise.all(rippleEffects.map(effect => 
    updateUserState(effect.targetUser, effect.stateChanges)
  ));
  
  // 5. Create butterfly record
  const butterfly = await createButterflyEffect({
    creator: username,
    choice,
    affectedUsers,
    rippleEffects
  });
  
  // 6. Generate narrative (async)
  generateNarrative(butterfly); // Don't await
  
  // 7. Check for community patterns
  checkCommunityPatterns(subreddit); // Don't await
  
  return { butterfly, affectedUsers, narrative: null };
}
```

## Data Models

### Redis Data Structure
```typescript
// User state (expires after 7 days of inactivity)
`user:${subreddit}:${username}:state` → UserRealityState

// Daily choice tracking (expires at midnight)
`user:${subreddit}:${username}:choices:${date}` → number

// Butterfly effects (expires after 24 hours)
`butterfly:${butterflyId}` → ButterflyEffect

// Community aggregates (updated every 5 minutes)
`community:${subreddit}:stats` → {
  totalUsers: number,
  avgTemperature: number,
  avgEnergy: number,
  avgInspiration: number,
  activeButterflies: number,
  dailyChoices: number
}

// Recent butterflies for visualization (sliding window, last 50)
`butterflies:recent:${subreddit}` → ButterflyEffect[]

// Mystery progress (persistent)
`mystery:${subreddit}:progress` → {
  cluesRevealed: number,
  conditionsMet: string[],
  solved: boolean
}

// Narrative cache (expires after 1 hour)
`narrative:${butterflyId}` → string
`narrative:daily:${subreddit}:${date}` → string
```

### Community Pattern Detection
```typescript
interface CommunityPattern {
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

// Pattern detection thresholds
const PATTERN_THRESHOLDS = {
  temperature_spike: { minUsers: 5, minChange: 0.5, timeWindow: 300000 }, // 5 min
  energy_wave: { minUsers: 8, minChange: 0.3, timeWindow: 600000 }, // 10 min
  inspiration_bloom: { minUsers: 3, minChange: 0.7, timeWindow: 180000 }, // 3 min
  synchronized_choice: { minUsers: 10, sameChoice: true, timeWindow: 120000 } // 2 min
};
```

## Error Handling

### Client-Side Error Recovery
```typescript
class ErrorHandler {
  // Network failures
  handleNetworkError(error: Error) {
    // Show cached state, queue actions for retry
    this.showOfflineMode();
    this.queuePendingActions();
  }
  
  // Invalid game state
  handleStateError(error: Error) {
    // Request fresh state from server
    this.requestStateRefresh();
  }
  
  // Rendering failures
  handleRenderError(error: Error) {
    // Fallback to simple visuals
    this.enableSafeMode();
  }
}
```

### Server-Side Error Handling
```typescript
// Rate limiting
app.use('/api/game/choice', rateLimit({
  windowMs: 60000, // 1 minute
  max: 5, // 5 choices per minute max
  message: 'Too many choices, slow down butterfly!'
}));

// Redis connection failures
async function withRedisRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 3; i++) {
    try {
      return await operation();
    } catch (error) {
      if (i === 2) throw error;
      await sleep(1000 * (i + 1));
    }
  }
}
```

## Testing Strategy

### Unit Testing Focus
```typescript
// Core engine tests
describe('ButterflyEngine', () => {
  test('calculates ripple effects correctly');
  test('respects daily choice limits');
  test('handles concurrent choices safely');
});

// State management tests
describe('UserStateManager', () => {
  test('applies state changes within bounds');
  test('persists state correctly');
  test('handles state corruption gracefully');
});

// Visual system tests
describe('VisualMapper', () => {
  test('maps state to colors correctly');
  test('generates appropriate particle configs');
  test('handles extreme state values');
});
```

### Integration Testing
```typescript
// End-to-end choice flow
test('complete choice flow', async () => {
  // 1. User makes choice
  // 2. Ripple effects calculated
  // 3. Other users' states updated
  // 4. Visual feedback generated
  // 5. Narrative created
});

// Community pattern detection
test('pattern detection', async () => {
  // Simulate coordinated user behavior
  // Verify pattern detection triggers
  // Check community effects applied
});
```

## Performance Considerations

### Client Optimization
- **Particle pooling:** Reuse particle objects to avoid garbage collection
- **State interpolation:** Smooth transitions between state changes
- **Texture atlasing:** Combine small textures for better performance
- **Culling:** Only render visible particles and effects

### Server Optimization
- **Redis pipelining:** Batch multiple operations
- **Async processing:** Non-blocking narrative generation
- **Caching:** Cache choice options and community stats
- **Connection pooling:** Efficient Redis connection management

### Mobile Performance
- **Reduced particle counts:** Scale effects based on device capability
- **Simplified shaders:** Use basic color mixing instead of complex effects
- **Touch optimization:** Larger touch targets, haptic feedback
- **Battery awareness:** Reduce update frequency when backgrounded

## Kiro Integration Points

### 1. Narrative Generation
```typescript
interface NarrativeRequest {
  type: 'butterfly_effect' | 'daily_summary' | 'mystery_clue' | 'pattern_description';
  context: {
    butterfly?: ButterflyEffect;
    communityStats?: CommunityStats;
    pattern?: CommunityPattern;
    mysteryProgress?: MysteryProgress;
  };
  style: 'poetic' | 'scientific' | 'mystical' | 'casual';
}

// Example Kiro prompts
const NARRATIVE_PROMPTS = {
  butterfly_effect: `
    Create a poetic 2-sentence description of this butterfly effect:
    ${user} chose ${choice}, affecting ${affectedUsers.length} people.
    Temperature shifted by ${tempChange}, energy by ${energyChange}.
    Make it feel magical and interconnected.
  `,
  
  daily_summary: `
    Summarize this subreddit's day in 3-4 sentences:
    ${totalChoices} choices made, community temperature: ${avgTemp}
    Major patterns: ${patterns.join(', ')}
    Make it feel like a living community story.
  `
};
```

### 2. Pattern Analysis
```typescript
interface PatternAnalysisRequest {
  communityData: {
    recentChoices: Choice[];
    stateHistory: UserRealityState[];
    timeWindow: number;
  };
  analysisType: 'trend_detection' | 'anomaly_detection' | 'prediction';
}

// Kiro analyzes community behavior patterns
async function analyzePatterns(subreddit: string): Promise<CommunityPattern[]> {
  const data = await getCommunityData(subreddit);
  const analysis = await kiro.analyzePatterns({
    communityData: data,
    analysisType: 'trend_detection'
  });
  
  return analysis.patterns.map(p => ({
    type: p.type,
    strength: p.confidence,
    description: p.narrative,
    participants: p.involvedUsers
  }));
}
```

### 3. Mystery System
```typescript
interface MysteryClue {
  id: string;
  condition: string; // What needs to happen
  clueText: string;   // Cryptic hint from Kiro
  revealed: boolean;
  progress: number;   // 0-1
}

// Kiro generates cryptic clues based on current community state
async function generateMysteryClue(subreddit: string): Promise<string> {
  const communityState = await getCommunityStats(subreddit);
  const mysteryProgress = await getMysteryProgress(subreddit);
  
  return await kiro.generateClue({
    communityTemperature: communityState.avgTemperature,
    communityEnergy: communityState.avgEnergy,
    progressSoFar: mysteryProgress.cluesRevealed,
    style: 'cryptic_poetic'
  });
}
```

## Success Metrics

### Engagement Metrics
- **Daily Active Users:** Target 50+ per subreddit
- **Choice Completion Rate:** >80% of users make at least 1 choice daily
- **Return Rate:** >60% of users return within 24 hours
- **Community Participation:** >70% of choices create visible ripple effects

### Technical Metrics
- **Response Time:** <2 seconds for choice processing
- **Uptime:** >99% availability during hackathon period
- **Mobile Performance:** >30 FPS on mid-range devices
- **Data Efficiency:** <1MB per user session

### Community Metrics
- **Pattern Emergence:** At least 1 community pattern detected per day per active subreddit
- **Mystery Engagement:** >30% of users interact with mystery clues
- **Narrative Quality:** Kiro-generated content rated >4/5 by users
- **Cross-User Connections:** Average user affects 10+ other users daily

This design provides a solid foundation for building an engaging, technically feasible game that showcases both Reddit's community features and Kiro's AI capabilities within our 9-day development timeline.