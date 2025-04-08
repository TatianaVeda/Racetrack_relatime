//backend/src/models/timer.js
import { initSocket, getSocketInstance } from '../sockets/socketServer.js';

let raceTimer = 0;
let raceTimerInterval = null;
let isRunning = false;

let lapTimer = 0;
let lapTimerInterval = null;
let isLapRunning = false;
let lapTimes = []; // Store completed lap times

function attachSocketIO(ioInstance) {
    initSocket(ioInstance);
    console.log("WebSocket attached to Race Sessions via initSocket");
   }
   
export const startRaceTimer = (ioInstance, raceDuration) => {
  console.log("startRaceTimer CALLED with duration:", raceDuration);

  if (raceTimerInterval) {
    console.log("Clearing existing race timer");
    clearInterval(raceTimerInterval);
    raceTimerInterval = null;
    currentRace = null;
  }

    raceTimer = raceDuration;
    isRunning = true;
    broadcastTimerUpdate(ioInstance, 'race', raceTimer, isRunning);
    ioInstance.emit("timer-update", {
      type: 'race',
      time: raceTimer,
      isRunning: true,
    });

    raceTimerInterval = setInterval(() => {
      if (raceTimer > 0) {
        raceTimer--;
        broadcastTimerUpdate(ioInstance, 'race', raceTimer, isRunning);
       } else {
        clearInterval(raceTimerInterval);
        raceTimerInterval = null;
        isRunning = false;
        //broadcastTimerUpdate(ioInstance, 'race', 0, isRunning); 
        ioInstance.emit('timer-finished'); 
        console.log("Race timer finished!");      
      }
    }, 1000);
    console.log("Race timer interval started", !!raceTimerInterval);
  
    return true;
};

export const stopRaceTimer = (ioInstance) => {
  if (isRunning) {
    clearInterval(raceTimerInterval);
    isRunning = false;
    //raceTimer = 0; // Reset the timer
    if (ioInstance) {
      //ioInstance.emit('race-timer-update', { type: 'race', time: raceTimer, isRunning: isRaceRunning });
      //ioInstance.emit('race-stopped');
    } else {
      console.warn("ioInstance is undefined when trying to emit 'timer-update'");
    }
    console.log("Race timer stopped at backend");
  }
};

export function getTimer() {
  return {
    raceTimer,
    lapTimer,
    isRunning,
    isLapRunning
  };
}


export const startLapTimer = (ioInstance) => {
  if (!isLapRunning && isRunning) {
    lapTimer = 0;
    isLapRunning = true;
    broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning);

    lapTimerInterval = setInterval(() => {
      lapTimer++;
      broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning);
    }, 1000);
  }
};

export const stopLapTimer = (ioInstance) => {
  if (isLapRunning) {
    clearInterval(lapTimerInterval);
    isLapRunning = false;

    lapTimes.push(lapTimer);
    console.log(`Lap completed: ${lapTimer} seconds`);
    //ioInstance.emit('lap-finished', lapTimer);

    lapTimer = 0;
    broadcastTimerUpdate(ioInstance, 'lap', lapTimer, isLapRunning, );
  }
};

export const broadcastTimerUpdate = (ioInstance, type, time, isRunning) => {
    console.log(`Emitting ${type} timer update: ${time} (Running: ${isRunning})`);
    ioInstance.emit('timer-update', { type, time, isRunning,
      timeRemaining: time, isRunning: isRunning  });
};
/*race timer logic - start, stop, reset, update timer */
/* 
let timer = 0;
let interval = null;
let ioInstance = null; 

function attachSocketIO(io) {
    ioInstance = io;
  }

function startTimer(duration, onUpdate, onFinish) {
    clearInterval(interval); // clear any existing timer
    timer = duration; // set the timer to the duration

    interval = setInterval(() => { // start a new timer
        timer -= 1; // decrement the timer
        if (ioInstance) ioInstance.emit('timerUpdate', timer); // Emit timer updates
        if (typeof onUpdate === 'function') onUpdate(timer); // update the UI
        
        if (timer <= 0) { // if the timer reaches 0
            clearInterval(interval); // stop the timer
            if (ioInstance) ioInstance.emit('timerFinished'); // Emit race finished event
            if (typeof onFinish === 'function') onFinish(); // call the onFinish callback
        }
    }, 1000); // update the UI every second
}

function stopTimer() {
    clearInterval(interval); // stop the timer
    timer = 0; // reset the timer
    if (ioInstance) ioInstance.emit('timerStopped'); // emit timer stopped event
}

function getTimer() {
    return timer; // return the current timer value
}

export { 
    attachSocketIO,
    startTimer,
    stopTimer,
    getTimer,
}; */