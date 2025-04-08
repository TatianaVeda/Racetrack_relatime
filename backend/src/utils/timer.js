//backend/src/models/timer.js
import dotenv from 'dotenv';
import { publish, EVENT_TYPES } from './eventEmitter.js';

// Load environment variables
dotenv.config();

// Check if we're in development mode
const isDevelopmentMode = process.env.DEV_MODE === 'true';

// Race timer state
let raceTimer = 0;
let raceTimerInterval = null;
let isRunning = false;

// Lap timer state
let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = [];

// Replace direct socket references with dependency injection
let socketInstance = null;

// Set the socket instance after it's initialized elsewhere
export function setSocketInstance(instance) {
  socketInstance = instance;
  console.log("Socket instance set in timer module");
  return socketInstance;
}

// Get the race duration based on mode (5 minutes in dev, 10 minutes in prod)
function getRaceDuration() {
  return isDevelopmentMode ? 300 : 600; // 5 minutes in dev, 10 minutes in prod
}

export function startRaceTimer(duration = 600) {
  if (raceTimerInterval) {
    clearInterval(raceTimerInterval);
  }
  raceTimer = duration || getRaceDuration();
  isRunning = true;
  
  // Publish via event emitter
  publish(EVENT_TYPES.TIMER_STARTED, { type: 'race', time: raceTimer, isRunning: true });
  
  // Also emit via socket if available
  if (socketInstance) {
    socketInstance.emit('timer-update', { type: 'race', time: raceTimer, isRunning: true });
  }
  
  raceTimerInterval = setInterval(() => {
    raceTimer -= 1;
    
    // Publish via event emitter
    publish(EVENT_TYPES.TIMER_UPDATED, { type: 'race', time: raceTimer, isRunning: true });
    
    // Also emit via socket if available
    if (socketInstance) {
      socketInstance.emit('timer-update', { type: 'race', time: raceTimer, isRunning: true });
    }
    
    if (raceTimer <= 0) {
      clearInterval(raceTimerInterval);
      raceTimerInterval = null;
      isRunning = false;
      
      // Publish via event emitter
      publish(EVENT_TYPES.TIMER_STOPPED, { type: 'race', time: 0, isRunning: false });
      
      // Also emit via socket if available
      if (socketInstance) {
        socketInstance.emit('timer-update', { type: 'race', time: 0, isRunning: false });
        socketInstance.emit('race-timer-expired');
      }
    }
  }, 1000);
  
  return raceTimer;
}

export function stopRaceTimer() {
  if (raceTimerInterval) {
    clearInterval(raceTimerInterval);
    raceTimerInterval = null;
    isRunning = false;
    
    // Publish via event emitter
    publish(EVENT_TYPES.TIMER_STOPPED, { type: 'race', time: raceTimer, isRunning: false });
    
    // Also emit via socket if available
    if (socketInstance) {
      socketInstance.emit('timer-update', { type: 'race', time: raceTimer, isRunning: false });
    }
  }
  
  return raceTimer;
}

export function getTimer() {
  return {
    time: raceTimer,
    isRunning
  };
}

export function startLapTimer() {
  if (lapTimerInterval) {
    clearInterval(lapTimerInterval);
  }
  
  lapTimer = 0;
  isLapRunning = true;
  
  // Publish via event emitter
  publish(EVENT_TYPES.TIMER_STARTED, { type: 'lap', time: lapTimer, isRunning: true });
  
  // Also emit via socket if available
  if (socketInstance) {
    socketInstance.emit('timer-update', { type: 'lap', time: lapTimer, isRunning: true });
  }
  
  lapTimerInterval = setInterval(() => {
    lapTimer += 1;
    
    // Publish via event emitter
    publish(EVENT_TYPES.TIMER_UPDATED, { type: 'lap', time: lapTimer, isRunning: true });
    
    // Also emit via socket if available
    if (socketInstance) {
      socketInstance.emit('timer-update', { type: 'lap', time: lapTimer, isRunning: true });
    }
  }, 1000);
  
  return lapTimer;
}

export function stopLapTimer() {
  if (lapTimerInterval) {
    clearInterval(lapTimerInterval);
    lapTimerInterval = null;
    isLapRunning = false;
    
    // Publish via event emitter
    publish(EVENT_TYPES.TIMER_STOPPED, { type: 'lap', time: lapTimer, isRunning: false });
    
    // Also emit via socket if available
    if (socketInstance) {
      socketInstance.emit('timer-update', { type: 'lap', time: lapTimer, isRunning: false });
    }
  }
  
  return lapTimer;
}

export function resetTimers() {
  stopRaceTimer();
  stopLapTimer();
  raceTimer = 0;
  lapTimer = 0;
  isRunning = false;
  isLapRunning = false;
  
  // Publish via event emitter
  publish(EVENT_TYPES.TIMER_UPDATED, { type: 'race', time: 0, isRunning: false });
  publish(EVENT_TYPES.TIMER_UPDATED, { type: 'lap', time: 0, isRunning: false });
  
  // Also emit via socket if available
  if (socketInstance) {
    socketInstance.emit('timer-update', { type: 'race', time: 0, isRunning: false });
    socketInstance.emit('timer-update', { type: 'lap', time: 0, isRunning: false });
  }
}

export const broadcastTimerUpdate = (ioInstance, type, time, isRunning) => {
  if (ioInstance) {
    ioInstance.emit('timer-update', { type, time, isRunning });
  } else {
    console.warn(`Cannot broadcast timer update: ioInstance is null`);
  }
};