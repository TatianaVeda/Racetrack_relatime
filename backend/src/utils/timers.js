// timers.js

let raceTimer = 0;
let raceTimerInterval = null;
let isRaceRunning = false;

let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = []; // Store completed lap times

export const startRaceTimer = (io, raceDuration) => {
  if (!io) {
    console.error("WebSocket instance is NULL in startRaceTimer");
    return;
  }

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

export const stopRaceTimer = (io) => {
  if (isRaceRunning) {
      clearInterval(raceTimerInterval);
      isRaceRunning = false;
      console.log("🛑 Race timer stopped.");
      io.emit("race-stopped");
  }
};

export const stopLapTimer = (io) => {
  if (isLapRunning) {
      clearInterval(lapTimerInterval);
      isLapRunning = false;
      console.log("🛑 Lap timer stopped.");
      io.emit("lap-stopped");
  }
};

export function getTimer() {
  return raceTimer; // return the current timer value
}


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

export const broadcastTimerUpdate = (io, type, time, isRunning) => {
  // Emit event to UI every second (this should remain)
  io.emit('timer-update', { type, time, isRunning });

  // Log only every 10 seconds or last 10 seconds
  if (time % 10 === 0 || time <= 10) {
      console.log(`🔄 Emitting ${type} timer update: ${time} (Running: ${isRunning})`);
  }
};
