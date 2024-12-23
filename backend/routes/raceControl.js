//raceControl.js

/*This route will handle requests related to the Race Control Interface, such as:
Managing race modes (Safe, Hazard, Danger, Finish).
Starting or ending a race session. */

const express = require('express'); 
const router = express.Router(); 

let currentRace = { // temporary data saving, will be replaced with actual race data
  mode: 'Safe', // default race mode
  timer: 600, // default timer, seconds
  drivers: [], // list of drivers
};


router.get('/', (req, res) => { // route to get the current race state
  res.json({ 
    message: 'Race Control - Current Race State', 
    race: currentRace, 
  });
});

router.post('/mode', (req, res) => { // route to update the race mode
  const { mode } = req.body; // get mode from request body
  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; // valid race modes
  if (!validModes.includes(mode)) { // check if mode is valid
    return res.status(400).json({ error: 'Invalid race mode' }); 
  }

  currentRace.mode = mode; // update race mode
  res.json({ message: 'Race mode updated', mode }); 
});

module.exports = router;
