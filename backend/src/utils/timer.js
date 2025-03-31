//backend/src/utils/timer.js
import { initSocket, getSocketInstance } from '../sockets/socketServer.js';

// Timer state variables
let raceTimer = 0;
let raceTimerInterval = null;
let isRaceRunning = false;

let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = []; // Store completed lap times

/**
 * Initialize Socket.IO connection for the timer
 * @param {Object} io - Socket.IO instance
 */
function attachSocketIO(io) {
    initSocket(io);
    console.log("WebSocket attached to Race Sessions via initSocket");
}

/**
 * Start the race timer
 * EMITS: timer-update, race-finished
 * @param {Object} io - Socket.IO instance
 * @param {number} raceDuration - Race duration in seconds
 */
export const startRaceTimer = (io, raceDuration) => {
  if (!isRaceRunning) {
    raceTimer = raceDuration;
    isRaceRunning = true;
    broadcastTimerUpdate(io, 'race', raceTimer, isRaceRunning);

    raceTimerInterval = setInterval(() => {
      if (raceTimer > 0) {
        raceTimer--;
        broadcastTimerUpdate(io, 'race', raceTimer, isRaceRunning);
      } else {
        clearInterval(raceTimerInterval);
        isRaceRunning = false;
        io.emit('race-finished');
      }
    }, 1000);
  }
};

/**
 * Stop the race timer
 * EMITS: race-stopped
 * @param {Object} io - Socket.IO instance
 */
export const stopRaceTimer = (io) => {
    if (isRaceRunning) {
        clearInterval(raceTimerInterval);
        isRaceRunning = false;
        io.emit('race-stopped');
        console.log("Race timer stopped at backend");
    }
};

/**
 * Get the current timer value
 * @returns {number} Current timer value in seconds
 */
export function getTimer() {
  return raceTimer; // return the current timer value
}

/**
 * Start the lap timer
 * EMITS: timer-update
 * @param {Object} io - Socket.IO instance
 */
export const startLapTimer = (io) => {
  if (!isLapRunning && isRaceRunning) {
    lapTimer = 0;
    isLapRunning = true;
    broadcastTimerUpdate(io, 'lap', lapTimer, isLapRunning);

    lapTimerInterval = setInterval(() => {
      lapTimer++;
      broadcastTimerUpdate(io, 'lap', lapTimer, isLapRunning);
    }, 1000);
  }
};

/**
 * Stop the lap timer
 * EMITS: lap-finished
 * @param {Object} io - Socket.IO instance
 */
export const stopLapTimer = (io) => {
  if (isLapRunning) {
    clearInterval(lapTimerInterval);
    isLapRunning = false;

    lapTimes.push(lapTimer);
    console.log(`Lap completed: ${lapTimer} seconds`);
    io.emit('lap-finished', lapTimer);

    lapTimer = 0;
    broadcastTimerUpdate(io, 'lap', lapTimer, isLapRunning);
  }
};

/**
 * Broadcast timer updates to all clients
 * EMITS: timer-update
 * @param {Object} io - Socket.IO instance
 * @param {string} type - Timer type ('race' or 'lap')
 * @param {number} time - Current time value
 * @param {boolean} isRunning - Whether the timer is running
 */
export const broadcastTimerUpdate = (io, type, time, isRunning) => {
    console.log(`Emitting ${type} timer update: ${time} (Running: ${isRunning})`);
    io.emit('timer-update', { type, time, isRunning });
};