import { Router } from 'express';
import { redisManager } from '../utils/redis.js';
import { sanitizeAndValidateInput } from '../utils/validation.js';
import { asyncHandler, APIError } from '../middleware/errorHandler.js';
import { CommunityPattern } from '../../shared/types/api.js';
import { PATTERN_THRESHOLDS } from '../../shared/types/game.js';

const router = Router();

/**
 * Get community patterns for a subreddit
 * GET /api/patterns/community/:subreddit
 */
router.get('/community/:subreddit', asyncHandler(async (req, res) => {
  const validation = sanitizeAndValidateInput(req.params);

  if (validation.errors.length > 0) {
    throw new APIError(validation.errors.join(', '), 400);
  }

  const { subreddit } = validation;
  if (!subreddit) {
    throw new APIError('Subreddit is required', 400);
  }

  // Get time window from query params (default 1 hour)
  const timeWindow = parseInt(req.query.timeWindow as string) || 3600000; // 1 hour in ms
  const maxTimeWindow = 24 * 60 * 60 * 1000; // 24 hours max
  const validTimeWindow = Math.min(timeWindow, maxTimeWindow);

  const patterns = await detectCommunityPatterns(subreddit, validTimeWindow);

  res.json({
    status: 'success',
    data: {
      patterns,
      subreddit,
      timeWindow: validTimeWindow,
      detected: Date.now()
    }
  });
}));

/**
 * Get mystery clues for a subreddit
 * GET /api/mysteries/clues/:subreddit
 */
router.get('/clues/:subreddit', asyncHandler(async (req, res) => {
  const validation = sanitizeAndValidateInput(req.params);

  if (validation.errors.length > 0) {
    throw new APIError(validation.errors.join(', '), 400);
  }

  const { subreddit } = validation;
  if (!subreddit) {
    throw new APIError('Subreddit is required', 400);
  }

  const mysteryProgress = await getMysteryProgress(subreddit);
  const clues = await generateMysteryClues(subreddit, mysteryProgress);

  res.json({
    status: 'success',
    data: {
      clues,
      progress: mysteryProgress,
      subreddit
    }
  });
}));

/**
 * Detect community patterns based on recent activity
 */
async function detectCommunityPatterns(subreddit: string, timeWindow: number): Promise<CommunityPattern[]> {
  const patterns: CommunityPattern[] = [];
  const now = Date.now();
  const cutoffTime = now - timeWindow;

  // Get recent butterflies within time window
  const recentButterflies = await redisManager.getRecentButterflies(subreddit, 100);
  const windowButterflies = recentButterflies.filter(b => b.timestamp >= cutoffTime);

  if (windowButterflies.length === 0) {
    return patterns;
  }

  // Detect temperature spike pattern
  const temperatureChanges = await getTemperatureChanges(subreddit, windowButterflies);
  if (temperatureChanges.users >= PATTERN_THRESHOLDS.temperature_spike.minUsers &&
    Math.abs(temperatureChanges.avgChange) >= PATTERN_THRESHOLDS.temperature_spike.minChange) {

    patterns.push({
      type: 'temperature_spike',
      strength: Math.min(Math.abs(temperatureChanges.avgChange), 1.0),
      participants: temperatureChanges.participants || [],
      duration: timeWindow,
      description: `A ${temperatureChanges.avgChange > 0 ? 'warming' : 'cooling'} wave swept through the community, affecting ${temperatureChanges.users} members.`
    });
  }

  // Detect synchronized choice pattern
  const choiceSync = detectSynchronizedChoices(windowButterflies);
  if (choiceSync.users >= PATTERN_THRESHOLDS.synchronized_choice.minUsers) {
    patterns.push({
      type: 'synchronized_choice',
      strength: choiceSync.synchronization,
      participants: choiceSync.participants || [],
      duration: timeWindow,
      description: `${choiceSync.users} community members made similar choices in harmony, creating a synchronized ripple effect.`
    });
  }

  // Detect energy wave pattern
  const energyWave = await getEnergyWave(subreddit, windowButterflies);
  if (energyWave.users >= PATTERN_THRESHOLDS.energy_wave.minUsers &&
    Math.abs(energyWave.avgChange) >= PATTERN_THRESHOLDS.energy_wave.minChange) {

    patterns.push({
      type: 'energy_wave',
      strength: Math.min(Math.abs(energyWave.avgChange), 1.0),
      participants: energyWave.participants || [],
      duration: timeWindow,
      description: `An energy ${energyWave.avgChange > 0 ? 'surge' : 'calm'} flowed through ${energyWave.users} community members.`
    });
  }

  return patterns;
}

/**
 * Calculate temperature changes from butterfly effects
 */
async function getTemperatureChanges(_subreddit: string, butterflies: any[]) {
  const participants = new Set<string>();
  let totalChange = 0;
  let changeCount = 0;

  for (const butterfly of butterflies) {
    participants.add(butterfly.creator);

    for (const ripple of butterfly.rippleChain) {
      participants.add(ripple.targetUser);
      totalChange += ripple.stateChanges.temperature;
      changeCount++;
    }
  }

  return {
    users: participants.size,
    participants: Array.from(participants),
    avgChange: changeCount > 0 ? totalChange / changeCount : 0
  };
}

/**
 * Detect synchronized choices
 */
function detectSynchronizedChoices(butterflies: any[]) {
  const choiceGroups: { A: string[], B: string[] } = { A: [], B: [] };

  for (const butterfly of butterflies) {
    const choice = butterfly.choice as 'A' | 'B';
    if (choice === 'A' || choice === 'B') {
      choiceGroups[choice].push(butterfly.creator);
    }
  }

  const maxGroup = choiceGroups.A.length > choiceGroups.B.length ? choiceGroups.A : choiceGroups.B;
  const totalChoices = butterflies.length;
  const synchronization = totalChoices > 0 ? maxGroup.length / totalChoices : 0;

  return {
    users: maxGroup.length,
    participants: maxGroup,
    synchronization
  };
}

/**
 * Calculate energy wave patterns
 */
async function getEnergyWave(_subreddit: string, butterflies: any[]) {
  const participants = new Set<string>();
  let totalChange = 0;
  let changeCount = 0;

  for (const butterfly of butterflies) {
    participants.add(butterfly.creator);

    for (const ripple of butterfly.rippleChain) {
      participants.add(ripple.targetUser);
      totalChange += ripple.stateChanges.energy;
      changeCount++;
    }
  }

  return {
    users: participants.size,
    participants: Array.from(participants),
    avgChange: changeCount > 0 ? totalChange / changeCount : 0
  };
}

/**
 * Get mystery progress for a subreddit
 */
async function getMysteryProgress(subreddit: string) {
  // This would be stored in Redis in a real implementation
  // For now, return mock progress based on community activity
  const communityStats = await redisManager.getCommunityStats(subreddit);

  if (!communityStats) {
    return {
      cluesRevealed: 0,
      conditionsMet: [],
      solved: false,
      totalClues: 5
    };
  }

  const progress = {
    cluesRevealed: Math.min(Math.floor(communityStats.dailyChoices / 10), 5),
    conditionsMet: [] as string[],
    solved: false,
    totalClues: 5
  };

  // Add conditions based on community stats
  if (communityStats.totalUsers >= 5) progress.conditionsMet.push('community_size');
  if (communityStats.dailyChoices >= 20) progress.conditionsMet.push('daily_activity');
  if (Math.abs(communityStats.avgTemperature) > 0.5) progress.conditionsMet.push('temperature_extreme');

  progress.solved = progress.conditionsMet.length >= 3 && progress.cluesRevealed >= 5;

  return progress;
}

/**
 * Generate mystery clues based on progress
 */
async function generateMysteryClues(_subreddit: string, progress: any) {
  const allClues = [
    "When five souls gather in digital harmony, the first whisper of the ancient pattern emerges...",
    "The temperature of collective emotion must reach beyond the mundane threshold of 0.5...",
    "Twenty choices in a single day's cycle shall unlock the second seal of understanding...",
    "In the dance of energy and inspiration, balance reveals the hidden path...",
    "When all conditions align and the community breathes as one, the final mystery unfolds..."
  ];

  const revealedClues = allClues.slice(0, progress.cluesRevealed);

  return {
    revealed: revealedClues,
    total: allClues.length,
    nextClueCondition: progress.cluesRevealed < allClues.length ?
      `Make ${(progress.cluesRevealed + 1) * 10} more community choices` :
      'All clues revealed'
  };
}

export default router;