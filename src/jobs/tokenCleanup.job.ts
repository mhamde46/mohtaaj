import { cleanupExpiredTokens } from '../modules/auth/auth.service';
import logger from '../config/logger.config';

/**
 * Background job to cleanup expired tokens from blacklist
 * Runs every 3 days at midnight
 */
export const startTokenCleanupJob = () => {
  // Run immediately on startup (optional)
  runTokenCleanup();

  // Schedule to run every 3 days (3 * 24 * 60 * 60 * 1000 milliseconds)
  const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

  setInterval(() => {
    runTokenCleanup();
  }, THREE_DAYS);

  logger.info('[Token Cleanup Job] Started - will run every 3 days');
};

/**
 * Execute token cleanup
 */
const runTokenCleanup = async () => {
  try {
    logger.info('[Token Cleanup Job] Starting cleanup of expired tokens...');
    const startTime = Date.now();

    const deletedCount = await cleanupExpiredTokens();

    const duration = Date.now() - startTime;

    logger.info({
      deletedCount,
      duration,
    }, `[Token Cleanup Job] Completed - Deleted ${deletedCount} expired tokens in ${duration}ms`);
  } catch (error) {
    logger.error({ err: error }, '[Token Cleanup Job] Error during token cleanup');
  }
};

/**
 * Manually trigger token cleanup (for testing or admin operations)
 */
export const triggerTokenCleanup = async () => {
  await runTokenCleanup();
};
