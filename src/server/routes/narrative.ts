import { Router } from 'express';
import { redisManager } from '../utils/redis.js';
import { sanitizeAndValidateInput } from '../utils/validation.js';
import { asyncHandler, APIError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * Get daily narrative summary for a subreddit
 * GET /api/narrative/daily/:subreddit
 */
router.get('/daily/:subreddit', asyncHandler(async (req, res) => {
  const validation = sanitizeAndValidateInput(req.params);
  
  if (validation.errors.length > 0) {
    throw new APIError(validation.errors.join(', '), 400);
  }

  if (!validation.subreddit || typeof validation.subreddit !== 'string') {
    throw new APIError('Subreddit is required', 400);
  }
  
  // Use type assertion since we've validated it's a string
  const subreddit = validation.subreddit as string;

  // Get date from query params (default to today)
  const dateParam = req.query.date;
  const date: string = (typeof dateParam === 'string' && dateParam.length > 0) 
    ? dateParam 
    : new Date().toISOString().substring(0, 10);
  
  // Validate date format (YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new APIError('Invalid date format. Use YYYY-MM-DD', 400);
  }

  let narrative = await redisManager.getDailyNarrative(subreddit);
  
  if (!narrative) {
    // Generate a basic narrative if none exists
    const communityStats = await redisManager.getCommunityStats(subreddit);
    const recentButterflies = await redisManager.getRecentButterflies(subreddit, 10);
    
    if (communityStats && recentButterflies.length > 0) {
      narrative = `Today in r/${subreddit}, ${communityStats.totalUsers} community members created ${communityStats.dailyChoices} butterfly effects. The community's collective temperature is ${communityStats.avgTemperature.toFixed(2)}, energy is ${communityStats.avgEnergy.toFixed(2)}, and inspiration flows at ${communityStats.avgInspiration.toFixed(2)}. ${recentButterflies.length} active butterflies continue to ripple through the community...`;
      
      // Cache the generated narrative
      await redisManager.setDailyNarrative(subreddit, narrative);
    } else {
      narrative = `The community of r/${subreddit} awaits its first butterfly effects. What ripples will emerge today?`;
    }
  }
  
  res.json({
    status: 'success',
    data: {
      narrative,
      subreddit,
      date,
      generated: Date.now()
    }
  });
}));

/**
 * Get narrative for a specific butterfly effect
 * GET /api/narrative/butterfly/:butterflyId
 */
router.get('/butterfly/:butterflyId', asyncHandler(async (req, res) => {
  const { butterflyId } = req.params;
  
  if (!butterflyId || typeof butterflyId !== 'string') {
    throw new APIError('Valid butterfly ID is required', 400);
  }

  // Check if butterfly exists
  const butterfly = await redisManager.getButterflyEffect(butterflyId);
  if (!butterfly) {
    throw new APIError('Butterfly effect not found', 404);
  }

  let narrative = await redisManager.getCachedNarrative(butterflyId);
  
  if (!narrative) {
    // Generate a basic narrative for the butterfly effect
    const choiceText = butterfly.choice === 'A' ? 'embraced change' : 'chose stability';
    const affectedCount = butterfly.affectedUsers.length;
    
    narrative = `${butterfly.creator} ${choiceText}, sending ripples through ${affectedCount} community member${affectedCount === 1 ? '' : 's'}. The butterfly effect spreads with ${butterfly.energy} energy, creating new possibilities in the interconnected web of choices.`;
    
    // Cache the generated narrative
    await redisManager.setCachedNarrative(butterflyId, narrative);
  }
  
  res.json({
    status: 'success',
    data: {
      narrative,
      butterflyId,
      butterfly: {
        id: butterfly.id,
        creator: butterfly.creator,
        choice: butterfly.choice,
        timestamp: butterfly.timestamp,
        affectedUsers: butterfly.affectedUsers.length
      }
    }
  });
}));

/**
 * Generate or regenerate narrative for a butterfly effect
 * POST /api/narrative/butterfly/:butterflyId/generate
 */
router.post('/butterfly/:butterflyId/generate', asyncHandler(async (req, res) => {
  const { butterflyId } = req.params;
  
  if (!butterflyId || typeof butterflyId !== 'string') {
    throw new APIError('Valid butterfly ID is required', 400);
  }

  // Check if butterfly exists
  const butterfly = await redisManager.getButterflyEffect(butterflyId);
  if (!butterfly) {
    throw new APIError('Butterfly effect not found', 404);
  }

  // Generate new narrative (this would integrate with Kiro in the future)
  const choiceText = butterfly.choice === 'A' ? 'embraced transformation' : 'chose contemplation';
  const affectedCount = butterfly.affectedUsers.length;
  const energyLevel = butterfly.energy > 75 ? 'powerful' : butterfly.energy > 50 ? 'moderate' : 'gentle';
  
  const narrative = `In a moment of ${energyLevel} intention, ${butterfly.creator} ${choiceText}. This choice resonated through the community fabric, touching ${affectedCount} soul${affectedCount === 1 ? '' : 's'} and creating ripples that continue to expand through the interconnected web of human experience.`;
  
  // Cache the new narrative
  await redisManager.setCachedNarrative(butterflyId, narrative);
  
  res.json({
    status: 'success',
    data: {
      narrative,
      butterflyId,
      generated: Date.now(),
      butterfly: {
        id: butterfly.id,
        creator: butterfly.creator,
        choice: butterfly.choice,
        energy: butterfly.energy
      }
    }
  });
}));

export default router;