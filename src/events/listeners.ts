import { gameBus, GameEventPayload } from './eventBus';
import * as pointsService from '../modules/points/points.service';
import * as badgesService from '../modules/badges/badges.service';
import * as challengesService from '../modules/challenges/challenges.service';

/**
 * Initialize all game event listeners
 * This connects the event bus to the gamification services
 */
export function initGameListeners() {
  console.log('Initializing game event listeners...');

  // Listen to all game events with wildcard
  gameBus.on('*', async (eventType: string, payload: GameEventPayload) => {
    try {
      const { userId, ...metadata } = payload;

      if (!userId) {
        console.error('Event payload missing userId:', eventType);
        return;
      }

      // Run all gamification handlers in parallel (non-blocking)
      await Promise.allSettled([
        // Award points based on rules
        pointsService.handleGameEvent(eventType, userId, metadata),

        // Check and award badges
        badgesService.handleGameEvent(userId),

        // Update challenge progress
        challengesService.handleGameEvent(eventType, userId),
      ]);
    } catch (error) {
      // Don't throw - we don't want gamification errors to break main app flow
      console.error(
        `Error in game event listeners for ${eventType}:`,
        error
      );
    }
  });

  console.log('Game event listeners initialized successfully');
}
