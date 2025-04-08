import { EventEmitter } from 'events';

// Create a singleton event emitter
export const emitter = new EventEmitter();

// Define event types as constants to avoid typos
export const EVENT_TYPES = {
  LAP_ADDED: 'lap_added',
  LAP_REMOVED: 'lap_removed',
  LEADERBOARD_UPDATED: 'leaderboard_updated',
  RACE_CREATED: 'race_created',
  RACE_SELECTED: 'race_selected',
  RACE_STATUS_CHANGED: 'race_status_changed',
  TIMER_STARTED: 'timer_started',
  TIMER_STOPPED: 'timer_stopped',
  TIMER_UPDATED: 'timer_updated',
  FLAG_CHANGED: 'flag_changed',
  RACE_ADDED: 'race_added',
  CURRENT_RACE_UPDATED: 'current_race_updated'
};

// Set max listeners to avoid memory leak warnings
emitter.setMaxListeners(20);

/**
 * Subscribe to an event
 * @param {string} eventType - The event type from EVENT_TYPES
 * @param {Function} listener - The callback function
 * @returns {Function} - Unsubscribe function
 */
export function subscribe(eventType, listener) {
  if (!Object.values(EVENT_TYPES).includes(eventType)) {
    console.warn(`Warning: Subscribing to an undefined event type: ${eventType}`);
  }
  
  emitter.on(eventType, listener);
  
  // Return unsubscribe function
  return () => {
    emitter.off(eventType, listener);
  };
}

/**
 * Publish an event
 * @param {string} eventType - The event type from EVENT_TYPES
 * @param {*} data - The event data
 */
export function publish(eventType, data) {
  if (!Object.values(EVENT_TYPES).includes(eventType)) {
    console.warn(`Warning: Publishing an undefined event type: ${eventType}`);
  }
  
  emitter.emit(eventType, data);
} 