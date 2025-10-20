/**
 * Utility functions for server-side operations
 */

/**
 * Generate a unique ID for butterfly effects
 */
export function generateUniqueId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `butterfly_${timestamp}_${randomPart}`;
}

/**
 * Sanitize username to prevent injection attacks
 */
export function sanitizeUsername(username: string): string {
  if (!username || typeof username !== 'string') {
    throw new Error('Invalid username');
  }
  
  // Remove any characters that aren't alphanumeric, underscore, or dash
  const sanitized = username.replace(/[^a-zA-Z0-9_-]/g, '');
  
  if (sanitized.length === 0) {
    throw new Error('Username contains no valid characters');
  }
  
  if (sanitized.length > 50) {
    throw new Error('Username too long');
  }
  
  return sanitized;
}

/**
 * Sanitize subreddit name to prevent injection attacks
 */
export function sanitizeSubreddit(subreddit: string): string {
  if (!subreddit || typeof subreddit !== 'string') {
    throw new Error('Invalid subreddit');
  }
  
  // Remove r/ prefix if present
  let sanitized = subreddit.replace(/^r\//, '');
  
  // Remove any characters that aren't alphanumeric or underscore
  sanitized = sanitized.replace(/[^a-zA-Z0-9_]/g, '');
  
  if (sanitized.length === 0) {
    throw new Error('Subreddit contains no valid characters');
  }
  
  if (sanitized.length > 50) {
    throw new Error('Subreddit name too long');
  }
  
  return sanitized;
}

/**
 * Validate choice input
 */
export function validateChoice(choice: any): choice is 'A' | 'B' {
  return choice === 'A' || choice === 'B';
}

/**
 * Validate choice ID format
 */
export function validateChoiceId(choiceId: string): boolean {
  if (!choiceId || typeof choiceId !== 'string') {
    return false;
  }
  
  // Choice IDs should be alphanumeric with underscores
  return /^[a-zA-Z0-9_]+$/.test(choiceId) && choiceId.length <= 100;
}

/**
 * Calculate time until next day (for choice reset)
 */
export function getTimeUntilNextDay(): number {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  
  return tomorrow.getTime() - now.getTime();
}

/**
 * Get current date string in YYYY-MM-DD format
 */
export function getCurrentDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Clamp a number between min and max values
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation between two values
 */
export function lerp(start: number, end: number, factor: number): number {
  return start + (end - start) * clamp(factor, 0, 1);
}

/**
 * Map a value from one range to another
 */
export function mapRange(
  value: number,
  fromMin: number,
  fromMax: number,
  toMin: number,
  toMax: number
): number {
  const factor = (value - fromMin) / (fromMax - fromMin);
  return lerp(toMin, toMax, factor);
}

/**
 * Generate a random number between min and max (inclusive)
 */
export function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * Pick a random element from an array
 */
export function randomChoice<T>(array: T[]): T {
  if (array.length === 0) {
    throw new Error('Cannot pick from empty array');
  }
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * Shuffle an array in place using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Debounce function to limit rapid calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

/**
 * Throttle function to limit call frequency
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

/**
 * Format a timestamp as a human-readable relative time
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days} day${days === 1 ? '' : 's'} ago`;
  } else if (hours > 0) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  } else {
    return 'just now';
  }
}

/**
 * Validate and parse JSON safely
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

/**
 * Create a delay promise
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}