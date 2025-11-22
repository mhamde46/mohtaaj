import { EventEmitter } from 'events';
import { GameEventType } from './eventTypes';
import prisma from '../config/database.config';

/**
 * Game Event Bus
 * Central event emitter for gamification system
 */
class GameEventBus extends EventEmitter {
  constructor() {
    super();
    // Increase max listeners to avoid warnings
    this.setMaxListeners(20);
  }
}

export const gameBus = new GameEventBus();

/**
 * Event payload interface
 */
export interface GameEventPayload {
  userId: string;
  timestamp?: Date;
  [key: string]: any;
}

/**
 * Emit a game event
 * @param eventType - Type of event
 * @param payload - Event data including userId
 */
export async function emitGameEvent(
  eventType: GameEventType | string,
  payload: GameEventPayload
) {
  try {
    // Add timestamp if not provided
    if (!payload.timestamp) {
      payload.timestamp = new Date();
    }

    // Log event to database for audit trail
    await prisma.eventLog.create({
      data: {
        eventType,
        userId: payload.userId,
        metadata: payload,
      },
    });

    // Emit to all listeners
    gameBus.emit(eventType, payload);
    gameBus.emit('*', eventType, payload);
  } catch (error) {
    console.error('Error emitting game event:', error);
  }
}

/**
 * Initialize event bus
 */
export function initEventBus() {
  console.log('Game event bus initialized');
}
