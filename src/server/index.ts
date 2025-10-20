import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import {
  GameStateResponse,
  ChoiceResponse,
  CommunityResponse
} from "../shared/types/api.js";
import {
  createServer,
  context,
  getServerPort,
} from "@devvit/web/server";
import { createPost } from "./core/post.js";
import { redisManager } from "./utils/redis.js";
import { butterflyEngine } from "./core/butterfly-engine.js";
import { sanitizeAndValidateInput } from "./utils/validation.js";

// Import middleware and routes
import { 
  errorHandler, 
  notFoundHandler, 
  requestLogger, 
  asyncHandler 
} from "./middleware/errorHandler.js";
import butterfliesRouter from "./routes/butterflies.js";
import narrativeRouter from "./routes/narrative.js";
import patternsRouter from "./routes/patterns.js";

const app = express();

// Global middleware setup
app.use(requestLogger);
app.use(cors({
  origin: true, // Allow all origins for Devvit
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.text({ limit: '10mb' }));

// Rate limiting configurations
const choiceRateLimit = rateLimit({
  windowMs: 60000, // 1 minute
  max: 5, // 5 choices per minute max
  message: { status: 'error', message: 'Too many choices, slow down butterfly!' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalRateLimit = rateLimit({
  windowMs: 60000, // 1 minute
  max: 100, // 100 requests per minute for general endpoints
  message: { status: 'error', message: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general rate limiting to all API routes
app.use('/api', generalRateLimit);

// Mount API route modules
app.use('/api/butterflies', butterfliesRouter);
app.use('/api/narrative', narrativeRouter);
app.use('/api/patterns', patternsRouter);
app.use('/api/mysteries', patternsRouter); // Mysteries are handled in patterns router

const router = express.Router();

// Health check endpoint
router.get('/api/health', asyncHandler(async (_req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    services: {
      redis: 'connected',
      butterflyEngine: 'operational'
    }
  };

  // Test Redis connection
  try {
    await redisManager.getActiveUsers('health-check');
    health.services.redis = 'connected';
  } catch (error) {
    health.services.redis = 'error';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
}));

// API documentation endpoint
router.get('/api', (_req, res) => {
  res.json({
    name: 'Butterfly Effect Game API',
    version: '1.0.0',
    description: 'API for the chaos theory-inspired community game',
    endpoints: {
      game: {
        'GET /api/game/state/:subreddit/:username': 'Get user game state and available choices',
        'POST /api/game/choice': 'Make a choice and trigger butterfly effects',
        'GET /api/game/community/:subreddit': 'Get community statistics and patterns'
      },
      butterflies: {
        'GET /api/butterflies/recent/:subreddit': 'Get recent butterfly effects',
        'GET /api/butterflies/user/:username': 'Get butterfly effects by user',
        'GET /api/butterflies/:butterflyId': 'Get specific butterfly effect'
      },
      narrative: {
        'GET /api/narrative/daily/:subreddit': 'Get daily community narrative',
        'GET /api/narrative/butterfly/:butterflyId': 'Get butterfly effect narrative',
        'POST /api/narrative/butterfly/:butterflyId/generate': 'Generate new narrative'
      },
      patterns: {
        'GET /api/patterns/community/:subreddit': 'Get community behavior patterns',
        'GET /api/mysteries/clues/:subreddit': 'Get mystery clues and progress'
      },
      system: {
        'GET /api/health': 'System health check',
        'GET /api': 'API documentation'
      }
    },
    rateLimit: {
      general: '100 requests per minute',
      choices: '5 requests per minute'
    }
  });
});

// Redis is automatically connected via Devvit

// Game State API - Get current user state and available choice
router.get<
  { subreddit: string; username: string },
  GameStateResponse | { status: string; message: string }
>("/api/game/state/:subreddit/:username", asyncHandler(async (req, res): Promise<void> => {
  try {
    // Validate and sanitize input
    const validation = sanitizeAndValidateInput(req.params);
    
    if (validation.errors.length > 0) {
      res.status(400).json({
        status: "error",
        message: validation.errors.join(', '),
      });
      return;
    }

    const { subreddit, username } = validation;
    
    if (!subreddit || !username) {
      res.status(400).json({
        status: "error",
        message: "subreddit and username are required",
      });
      return;
    }

    // Get user state
    const userState = await butterflyEngine.getUserStateOrCreate(username, subreddit);
    
    // Get available choice if user has choices remaining
    let availableChoice = null;
    if (userState.choicesRemaining > 0) {
      availableChoice = butterflyEngine.generateChoiceForUser(userState);
    }

    // Get community stats
    let communityStats = await redisManager.getCommunityStats(subreddit);
    if (!communityStats) {
      const activeUsers = await redisManager.getActiveUsers(subreddit);
      communityStats = {
        totalUsers: activeUsers.length,
        avgTemperature: 0.0,
        avgEnergy: 0.0,
        avgInspiration: 0.0,
        activeButterflies: 0,
        dailyChoices: 0
      };
    }

    // Get recent butterflies
    const recentButterflies = await redisManager.getRecentButterflies(subreddit, 5);

    res.json({
      type: "game_state",
      userState,
      availableChoice,
      communityStats,
      recentButterflies
    });
  } catch (error) {
    throw error;
  }
}));

// Choice API - Make a choice and trigger butterfly effects
router.post<
  {},
  ChoiceResponse | { status: string; message: string },
  { username: string; subreddit: string; choice: 'A' | 'B'; choiceId: string }
>("/api/game/choice", choiceRateLimit, asyncHandler(async (req, res): Promise<void> => {
  try {
    // Validate and sanitize input
    const validation = sanitizeAndValidateInput(req.body);
    
    if (validation.errors.length > 0) {
      res.status(400).json({
        status: "error",
        message: validation.errors.join(', '),
      });
      return;
    }

    const { username, subreddit, choice, choiceId } = validation;
    
    if (!username || !subreddit || !choice || !choiceId) {
      res.status(400).json({
        status: "error",
        message: "username, subreddit, choice, and choiceId are required",
      });
      return;
    }

    // Process the choice using butterfly engine
    const result = await butterflyEngine.processChoice(
      username,
      subreddit,
      choice,
      choiceId
    );

    res.json({
      type: "choice_made",
      butterfly: result.butterfly,
      affectedUsers: result.affectedUsers,
      newUserState: result.newUserState,
      narrative: `${username} chose ${choice === 'A' ? 'warmth' : 'coolness'}, sending ripples through the community...`
    });
  } catch (error) {
    throw error;
  }
}));

// Community API - Get community stats and patterns
router.get<
  { subreddit: string },
  CommunityResponse | { status: string; message: string }
>("/api/game/community/:subreddit", asyncHandler(async (req, res): Promise<void> => {
  try {
    // Validate and sanitize input
    const validation = sanitizeAndValidateInput(req.params);
    
    if (validation.errors.length > 0) {
      res.status(400).json({
        status: "error",
        message: validation.errors.join(', '),
      });
      return;
    }

    const { subreddit } = validation;
    
    if (!subreddit) {
      res.status(400).json({
        status: "error",
        message: "subreddit is required",
      });
      return;
    }

    // Get community stats
    let communityStats = await redisManager.getCommunityStats(subreddit);
    
    if (!communityStats) {
      // Calculate fresh stats
      const activeUsers = await redisManager.getActiveUsers(subreddit);
      const recentButterflies = await redisManager.getRecentButterflies(subreddit, 50);
      
      // Calculate averages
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

      communityStats = {
        totalUsers: validUsers,
        avgTemperature: validUsers > 0 ? totalTemp / validUsers : 0,
        avgEnergy: validUsers > 0 ? totalEnergy / validUsers : 0,
        avgInspiration: validUsers > 0 ? totalInspiration / validUsers : 0,
        activeButterflies: recentButterflies.length,
        dailyChoices: recentButterflies.filter(b => 
          Date.now() - b.timestamp < 24 * 60 * 60 * 1000
        ).length
      };

      await redisManager.setCommunityStats(subreddit, communityStats);
    }

    // Get recent butterfly effects
    const recentButterflies = await redisManager.getRecentButterflies(subreddit, 10);

    res.json({
      type: "community_update",
      stats: communityStats,
      patterns: [], // TODO: Implement pattern detection
      recentButterflies
    });
  } catch (error) {
    throw error;
  }
}));

router.post("/internal/on-app-install", async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      status: "success",
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: "error",
      message: "Failed to create post",
    });
  }
});

router.post("/internal/menu/post-create", async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: "error",
      message: "Failed to create post",
    });
  }
});

app.use(router);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

const server = createServer(app);
server.on("error", (err) => console.error(`server error; ${err.stack}`));
server.listen(getServerPort());
