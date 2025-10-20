import { Router } from 'express';
import { redisManager } from '../utils/redis.js';
import { sanitizeAndValidateInput } from '../utils/validation.js';
import { asyncHandler, APIError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * Get recent butterfly effects for a subreddit
 * GET /api/butterflies/recent/:subreddit
 */
router.get('/recent/:subreddit', asyncHandler(async (req, res) => {
  const validation = sanitizeAndValidateInput(req.params);
  
  if (validation.errors.length > 0) {
    throw new APIError(validation.errors.join(', '), 400);
  }

  const { subreddit } = validation;
  if (!subreddit) {
    throw new APIError('Subreddit is required', 400);
  }

  // Get limit from query params (default 10, max 50)
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
  
  const butterflies = await redisManager.getRecentButterflies(subreddit, limit);
  
  res.json({
    status: 'success',
    data: {
      butterflies,
      count: butterflies.length,
      subreddit
    }
  });
}));

/**
 * Get butterfly effects created by a specific user
 * GET /api/butterflies/user/:username
 */
router.get('/user/:username', asyncHandler(async (req, res) => {
  const validation = sanitizeAndValidateInput(req.params);
  
  if (validation.errors.length > 0) {
    throw new APIError(validation.errors.join(', '), 400);
  }

  const { username } = validation;
  if (!username) {
    throw new APIError('Username is required', 400);
  }

  // Get subreddit from query params
  const subredditValidation = sanitizeAndValidateInput(req.query);
  if (subredditValidation.errors.length > 0) {
    throw new APIError(subredditValidation.errors.join(', '), 400);
  }

  const { subreddit } = subredditValidation;
  if (!subreddit) {
    throw new APIError('Subreddit query parameter is required', 400);
  }

  // Get all recent butterflies and filter by creator
  const allButterflies = await redisManager.getRecentButterflies(subreddit, 50);
  const userButterflies = allButterflies.filter(b => b.creator === username);
  
  // Limit to last 10
  const limitedButterflies = userButterflies.slice(0, 10);
  
  res.json({
    status: 'success',
    data: {
      butterflies: limitedButterflies,
      count: limitedButterflies.length,
      username,
      subreddit
    }
  });
}));

/**
 * Get a specific butterfly effect by ID
 * GET /api/butterflies/:butterflyId
 */
router.get('/:butterflyId', asyncHandler(async (req, res) => {
  const { butterflyId } = req.params;
  
  if (!butterflyId || typeof butterflyId !== 'string') {
    throw new APIError('Valid butterfly ID is required', 400);
  }

  const butterfly = await redisManager.getButterflyEffect(butterflyId);
  
  if (!butterfly) {
    throw new APIError('Butterfly effect not found', 404);
  }
  
  res.json({
    status: 'success',
    data: {
      butterfly
    }
  });
}));

export default router;