//backend/src/models/timer.js

/*race timer logic - start, stop, reset, update timer */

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

module.exports = { 
    attachSocketIO,
    startTimer,
    stopTimer,
    getTimer,
};