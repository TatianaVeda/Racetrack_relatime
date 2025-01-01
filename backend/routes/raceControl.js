//raceControl.js

/*Race Control Interface
managing race modes, starting or ending a race session */

const express = require('express');
const { startTimer, stopTimer, getTimer } = require('../../models/timer');

const router = express.Router(); 
let ioInstance = null; // socket.IO instance

let currentRace = { // temporary data saving, will be replaced with actual race data
  mode: 'Safe', // default race mode
  timer: 600, // default timer, seconds
  drivers: [], // list of drivers
};

function attachSocketIO(io) {// attach Socket.IO instance
  ioInstance = io;
}

router.get('/', (req, res) => { // route to get the current race state
  res.json({ 
    message: 'Race Control - Current Race State', 
    race: currentRace, 
  });
});

router.post('/start', (req, res) => { 
  const { duration } = req.body || {}; // get the duration from the query string
  const raceDuration = duration || currentRace.timer; // use the duration or the current timer

  startTimer( 
    raceDuration, 
    (remainingTime) => { // update the ui with the remaining time
      currentRace.timer = remainingTime; 
      if (ioInstance) ioInstance.emit('timerUpdate', remainingTime); // send the update to the client
    },
    () => {
      if (ioInstance) ioInstance.emit('raceFinished', { message: 'Race over' });
    }
  );

  res.json({ message: 'Timer started', timer: raceDuration }); 
});

router.post('/stop', (req, res) => { 
  stopTimer(); 
  res.json({ message: 'Timer stopped' });
});

router.get('/timer', (req, res) => {
  const timerValue = getTimer(); // get the current timer value
  res.json({ message: 'Current timer value', timer: timerValue });
});

module.exports = { router, attachSocketIO };
