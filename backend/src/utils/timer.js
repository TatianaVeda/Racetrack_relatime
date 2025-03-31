//backend/src/utils/timer.js

// Remove circular dependency with socketServer
let raceTimer = 0;
let raceTimerInterval = null;
let isRaceRunning = false;

let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = []; // Store completed lap times

// Export startRaceTimer as a named export
export const startRaceTimer = (ioInstance, raceDuration) => {
  if (raceTimerInterval) {
    clearInterval(raceTimerInterval);
  }
  
  if (!isRaceRunning) {
    raceTimer = raceDuration;
    isRaceRunning = true;
    broadcastTimerUpdate(ioInstance, 'race', raceTimer, isRaceRunning);

    raceTimerInterval = setInterval(() => {
      if (raceTimer > 0) {
        raceTimer--;
        broadcastTimerUpdate(ioInstance, 'race', raceTimer, isRaceRunning);
      } else {
        clearInterval(raceTimerInterval);
        isRaceRunning = false;
        broadcastTimerUpdate(ioInstance, 'race', 0, isRaceRunning); 
        ioInstance.emit('race-finished');       
      }
    }, 1000);
  }
  
  return raceTimer;
};

export const stopRaceTimer = (ioInstance) => {
  if (isRaceRunning) {
    clearInterval(raceTimerInterval);
    isRaceRunning = false;
    if (ioInstance) {
      ioInstance.emit('race-stopped');
    } else {
      console.warn("ioInstance is undefined when trying to emit 'race-stopped'");
    }        
    console.log("Race timer stopped at backend");
  }
  return raceTimer;
};

export const getTimer = () => {
  return raceTimer; // return the current timer value
};

export const getRaceTimerStatus = () => {
  return {
    timeRemaining: raceTimer,
    isRunning: isRaceRunning
  };
};

export const getLapTimerStatus = () => {
  return {
    time: lapTimer,
    isRunning: isLapRunning
  };
};

export const startLapTimer = (ioInstance) => {
  if (!isLapRunning && isRaceRunning) {
    lapTimer = 0;
    isLapRunning = true;
    broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning);

    lapTimerInterval = setInterval(() => {
      lapTimer++;
      broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning);
    }, 1000);
  }
  return lapTimer;
};

export const stopLapTimer = (ioInstance) => {
  if (isLapRunning) {
    clearInterval(lapTimerInterval);
    isLapRunning = false;

    lapTimes.push(lapTimer);
    console.log(`Lap completed: ${lapTimer} seconds`);
    ioInstance.emit('lap-finished', lapTimer);

    lapTimer = 0;
    broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning);
  }
  return lapTimes;
};

// Helper function (not exported)
const broadcastTimerUpdate = (ioInstance, type, time, isRunning) => {
  if (!ioInstance) {
    console.warn(`Cannot broadcast timer update: ioInstance is ${ioInstance}`);
    return;
  }
  
  console.log(`Emitting ${type} timer update: ${time} (Running: ${isRunning})`);
  ioInstance.emit('timer-update', { type, time, isRunning });
};

// Reset timers - useful for testing or restarting the server
export const resetTimers = () => {
  // Clear intervals
  if (raceTimerInterval) clearInterval(raceTimerInterval);
  if (lapTimerInterval) clearInterval(lapTimerInterval);
  
  // Reset values
  raceTimer = 0;
  isRaceRunning = false;
  lapTimer = 0;
  isLapRunning = false;
  lapTimes = [];
  
  return { raceTimer, lapTimer, lapTimes };
};