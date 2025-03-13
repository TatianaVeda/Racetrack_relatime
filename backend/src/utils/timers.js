// timers.js

let raceTimer = 0;
let raceTimerInterval = null;
let isRaceRunning = false;

let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = []; // Store completed lap times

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

export const stopRaceTimer = (io) => {
    if (isRaceRunning) {
        clearInterval(raceTimerInterval);
        isRaceRunning = false;
        io.emit('race-stopped');
        console.log("Race timer stopped at backend");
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

export const broadcastTimerUpdate = (io, type, time, isRunning) => {
    console.log(`Emitting ${type} timer update: ${time} (Running: ${isRunning})`);
    io.emit('timer-update', { type, time, isRunning });
};
