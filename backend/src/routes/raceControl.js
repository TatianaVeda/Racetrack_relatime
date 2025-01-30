//backend/src/routes/raceControl.js

/*Race Control Interface
managing race modes, starting or ending a race session */

const express = require('express');
const { startTimer, stopTimer, getTimer } = require('../models/timer');
const { accessControl } = require('../middleware/accessControl');
//const { updateRaceMode, getCurrentRace, transitionToNextRace } = require('../models/raceSessions');

const router = express.Router(); 
let ioInstance = null; // socket.IO instance
function attachSocketIO(io) {// attach Socket.IO instance
  ioInstance = io;
}
//const RACE_CONTROL_KEY = process.env.RACE_CONTROL_KEY || 'defaultKey';
//router.use(accessControl(RACE_CONTROL_KEY));

const { 
   setCurrentRace,
   updateRaceMode,
   getCurrentRace,
   markRaceAsCompleted,
   getNextRace,
   transitionToNextRace,
  } = require('../models/raceSessions');

function createRaceControlRouter(devMode) {
  const router = express.Router();
  const VALID_MODES = ['Safe', 'Hazard', 'Danger', 'Finish']; //race modes
 
   let currentRace = { // temporary data saving, will be replaced with actual race data
   mode: 'Safe', // default race mode
   timer: 600, // default timer, seconds
   drivers: [], // list of drivers
  }; 

  router.use((req, res, next) => { // middleware to check access keys
    const accessKey = req.headers['x-access-key'];
    if (!accessKey || accessKey !== process.env.RACE_CONTROL_KEY) {
      return res.status(401).json({ error: 'Invalid or missing access key.' });
    }
    next();
  });

router.get('/', (req, res) => { // route to get the current race state
  const races = getCurrentRace(); // fetch current race session
  res.json({ 
    message: 'Race Control - Current Race State', 
    races, //: currentRace, 
  });
});

router.post('/start', (req, res) => { 
  const { duration } = req.body || {}; // get the duration from the request body
  const raceDuration = devMode ? 60 : duration || 600 || getTimer; // use the duration or the current timer
   VALID_MODES = 'Safe'; //races.mode
  
  startTimer( 
    raceDuration, 
    (remainingTime) => { // update the ui with the remaining time
      currentRace.timer = remainingTime; 
      if (ioInstance) {
        ioInstance.emit('timerUpdate', remainingTime); // send the update to the client
        ioInstance.emit('raceModeUpdate', { mode: currentRace.mode });  
        }
      },
    () => {
      if (ioInstance) ioInstance.emit('raceStopped', { message: 'Race over' });
    }
  );

  res.json({ message: 'Timer started', timer: raceDuration }); 
});

router.post('/changeMode', (req, res) => {
  const { mode } = req.body;
  if (!mode) return res.status(400).json({ error: 'Race mode is required.' });

  //const currentRace = updateRaceMode(mode);  update race mode
  if (!currentRace) return res.status(404).json({ error: 'Race not found.' });

  if (ioInstance) ioInstance.emit('raceModeUpdate', { mode }); // send update to frontend
  res.json({ message: `Race mode updated to ${mode}. `, currentRace});
});

router.post('/stop', (req, res) => { 
  stopTimer(); 
  res.json({ message: 'Timer stopped' });
});

router.get('/timer', (req, res) => {
  const timerValue = getTimer(); // get the current timer value
  res.json({ message: 'Current timer value', timer: timerValue });
});

router.post('/restart', (req, res) => { // restart the race timer
  const currentRace = getCurrentRace();
  if (!currentRace) return res.status(404).json({ error: 'No active race to restart.' });

  const { duration } = req.body || {};
  const raceDuration = devMode ? 60 : duration || 600;

  startTimer(
    raceDuration,
    (remainingTime) => {
      if (ioInstance) ioInstance.emit('timerUpdate', remainingTime);
    },
    () => {
      if (ioInstance) ioInstance.emit('raceFinished', { message: 'Race over' });
    }
  );

  currentRace.timer = raceDuration;
  res.json({ message: 'Timer restarted', timer: raceDuration });
});


router.post('/finish', (req, res) => { 
  stopTimer(); 
  res.json({ message: 'Race finished' });
});
router.post('/complete', (req, res) => { // mark the race as completed
  const completedRace = markRaceAsCompleted();
  if (!completedRace) return res.status(404).json({ error: 'No active race' });

  if (ioInstance) ioInstance.emit('raceCompleted', completedRace);
  res.json({ message: 'Race finished', completedRace });
});

router.get('/next', (req, res) => {
  const nextRace = transitionToNextRace();
  if (!nextRace) return res.status(404).json({ error: 'No upcoming races.' });

  if (nextRace.error)return res.status(400).json({ error: nextRace.error });

  if (ioInstance) ioInstance.emit('nextRaceActivated', nextRace);
  res.json({ message: 'Next race started.', nextRace });
 });

return router;
}
module.exports = { createRaceControlRouter, attachSocketIO };
