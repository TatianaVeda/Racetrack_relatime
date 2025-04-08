import { publish, EVENT_TYPES } from '../utils/eventEmitter.js';

// Track current flag state
let currentFlag = 'green'; // Default flag (green, yellow, red, black, checkered)

export function changeFlag(flagColor) {
  try {
    const validFlags = ['green', 'yellow', 'red', 'black', 'checkered'];
    
    if (!validFlags.includes(flagColor)) {
      console.error(`Invalid flag color: ${flagColor}`);
      return { error: 'Invalid flag color' };
    }
    
    currentFlag = flagColor;
    
    // Publish flag change event
    const flagData = { flag: flagColor, timestamp: new Date().toISOString() };
    publish(EVENT_TYPES.FLAG_CHANGED, flagData);
    
    console.log(`Race flag changed to ${flagColor}`);
    return flagData;
  } catch (error) {
    console.error('Error changing race flag:', error);
    return { error: 'Failed to change flag' };
  }
}

/**
 * Get the current flag color
 * @returns {string} The current flag color
 */
export function getCurrentFlag() {
  return currentFlag;
} 