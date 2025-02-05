// backend/src/routes/lapLineTracker.js

const express = require('express');
<<<<<<< HEAD
const router = express.Router();
const { accessControl } = require('../middleware/accessControl');

=======
const { accessControl } = require('../middleware/accessControl');
const router = express.Router();
>>>>>>> origin/main
const LAP_LINE_TRACKER_KEY = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
router.use(accessControl(LAP_LINE_TRACKER_KEY));

const { addLap, getLapsForRace, resetLapsForRace } = require('../models/lapLineTracker');

<<<<<<< HEAD
router.get('/', (req, res) => {
=======
router.get('', (req, res) => {
>>>>>>> origin/main
    console.log('Access Key Validated Successfully');
    res.status(200).json({ message: 'Access granted to Lap Line Tracker.' });
});  

<<<<<<< HEAD

router.post('/add', (req, res) => { // add a lap for a driver
  const raceId = Number(req.body.raceId); //conversion to number
  const { driver, car, lapTime } = req.body;

  if (!raceId || !driver || !car || lapTime == null) {
      return res.status(400).json({ error: 'raceId, driver, car, and lapTime are required.' });
  }

  const lapEntry = addLap(raceId, driver, car, lapTime);
  if (lapEntry.error) {
      return res.status(400).json({ error: lapEntry.error });
  }

  res.status(201).json(lapEntry);
});

router.get('/:raceId', (req, res) => { // get  laps for a specific race
  console.log('Lap Tracker Route Reached');
  const { raceId } = req.params;

  if (!raceId) {
      return res.status(400).json({ error: 'raceId is required.' });
  }

  const lapsForRace = getLapsForRace(Number(raceId));
  res.status(200).json(lapsForRace);
});

router.post('/reset/:raceId', (req, res) => { // reset laps for a specific race
  const { raceId } = req.params;

  if (!raceId) {
      return res.status(400).json({ error: 'raceId is required.' });
  }

  const result = resetLapsForRace(Number(raceId));
  res.status(200).json(result);
});

module.exports = router;

//  res.json({ message: 'Lap Line Tracker Interface' });
// router.post('/some-action', (req, res) => {
//   res.json({ message: 'Action performed!' });
// });
=======
router.post('/add', (req, res) => { // add a lap for a driver
    const raceId = Number(req.body.raceId); //conversion to number
    const { driver, car, lapTime } = req.body;

    if (!raceId || !driver || !car || lapTime == null) {
        return res.status(400).json({ error: 'raceId, driver, car, and lapTime are required.' });
    }

    const lapEntry = addLap(raceId, driver, car, lapTime);
    if (lapEntry.error) {
        return res.status(400).json({ error: lapEntry.error });
    }

    res.status(201).json(lapEntry);
});

router.get('/:raceId', (req, res) => { // get  laps for a specific race
    console.log('Lap Tracker Route Reached');
    const { raceId } = req.params;

    if (!raceId) {
        return res.status(400).json({ error: 'raceId is required.' });
    }

    const lapsForRace = getLapsForRace(Number(raceId));
    res.status(200).json(lapsForRace);
});

router.post('/reset/:raceId', (req, res) => { // reset laps for a specific race
    const { raceId } = req.params;

    if (!raceId) {
        return res.status(400).json({ error: 'raceId is required.' });
    }

    const result = resetLapsForRace(Number(raceId));
    res.status(200).json(result);
});

module.exports = router;
>>>>>>> origin/main
