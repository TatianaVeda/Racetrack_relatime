//backend/src/routes/raceControl.js

/*Race Control Interface
managing race modes, starting or ending a race session */

const express = require('express');
const { startTimer, stopTimer, getTimer } = require('../models/timer');

let ioInstance = null; // socket.IO instance

function attachSocketIO(io) {// attach Socket.IO instance
  ioInstance = io;
 }

function createRaceControlRouter(devMode) {
  const router = express.Router();

router.get('/', (req, res) => { // route to get the current race state
  const races = getAllRaceSessions(); // fetch current race sessions
  res.json({ 
    message: 'Race Control - Current Race State', 
    races, 
  });
});

router.post('/start', (req, res) => { 
  const { duration } = req.body || {}; // get the duration from the request body
  const raceDuration = devMode ? 60 : duration || 600;  

  startTimer( 
    raceDuration, 
    (remainingTime) => { // update the ui with the remaining time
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

return router;
}

module.exports = { router, attachSocketIO };
