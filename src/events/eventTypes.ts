/**
 * Game Event Types
 * All events that can trigger points, badges, or challenges
 */
export const GameEvents = {
  // Auth events
  USER_REGISTERED: 'USER_REGISTERED',
  EMAIL_VERIFIED: 'EMAIL_VERIFIED',
  USER_LOGIN:"USER_LOGIN",

  // Item events
  ITEM_POSTED: 'ITEM_POSTED',
  ITEM_CLOSED: 'ITEM_CLOSED',
  ITEM_FEATURED: 'ITEM_FEATURED',

  // Transaction events
  OFFER_MADE: 'OFFER_MADE',
  OFFER_ACCEPTED: 'OFFER_ACCEPTED',
  OFFER_REJECTED: 'OFFER_REJECTED',

  // Social events

  RATING_RECEIVED: 'RATING_RECEIVED',

  // Request events

  REQUEST_FULFILLED: 'REQUEST_FULFILLED',

  // Engagement events

  PROFILE_COMPLETED: 'PROFILE_COMPLETED',

  // Referral events
  REFERRAL_MADE: 'REFERRAL_MADE',
  REFERRAL_COMPLETED: 'REFERRAL_COMPLETED',
} as const;

export type GameEventType = typeof GameEvents[keyof typeof GameEvents];
