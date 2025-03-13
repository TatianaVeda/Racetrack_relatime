// backend/src/routes/raceControl.js
import express from 'express';
import { accessControl } from '../middleware/accessControl.js';
import { startRaceTimer, stopRaceTimer, getTimer } from '../utils/timers.js';
import { lapCompleted } from '../models/lapLineTracker.js';
import {
  setCurrentRace,
  updateRaceMode,
  getCurrentRace,
  getAllRaceSessions,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
  loadRaceSessions,
  saveRaceSessions,
  raceSessions
} from '../models/raceSessions.js';
//const { default: RaceCountdown } = require('../../../frontend/src/pages/RaceCountdown');

let ioInstance = null;

export function attachSocketIO(io) {
  ioInstance = io;
}

export function createRaceControlRouter(devMode) {
  const router = express.Router();
  const RACE_CONTROL_KEY = process.env.RACE_CONTROL_KEY;
  if (!RACE_CONTROL_KEY) {
    console.error("RACE_CONTROL_KEY is missing. Set it in the environment variables.");
    process.exit(1);
  }
router.use(accessControl(RACE_CONTROL_KEY));

  const VALID_MODES = ['Safe', 'Hazard', 'Danger', 'Finish'];

  router.use((req, res, next) => {
    const accessKey = process.env.FRONT_DESK_KEY || "";
    if (!accessKey) {
      console.error("Access Key is missing!");
    }
    console.log(`Received Key: ${accessKey}`);
    if (!accessKey) {
      return res.status(400).json({ error: "Access key is missing." });
    }
    next();
  });

  router.get('/', (req, res) => {
    const races = getAllRaceSessions();
    res.json({ message: 'Race Control - Current Race State', races });
  });

  router.get('/current', (req, res) => {
    const currentRace = getCurrentRace();
    if (!currentRace) return res.status(404).json({ error: 'No active race.' });
    return res.json({ message: 'Current race mode fetched successfully.', mode: currentRace.mode });
  });

  router.post('/current', (req, res) => {
    const { raceId } = req.body;
    if (!raceId) return res.status(400).json({ error: 'Race ID is required.' });

    const currentRace = setCurrentRace(raceId);
    if (!currentRace) return res.status(404).json({ error: 'Race not found.' });

    if (ioInstance) ioInstance.emit('currentRaceUpdated', currentRace);
    res.json({ message: 'Current race set successfully.', currentRace });
  });

  router.post('/mode', (req, res) => {
    const { mode } = req.body;
    if (!mode) return res.status(400).json({ error: 'Race mode is required.' });

    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({ error: `Invalid mode. Supported modes are: ${VALID_MODES.join(', ')}.` });
    }

    const result = updateRaceMode(mode);
    if (result.error) return res.status(400).json({ error: result.error });

    if (ioInstance) ioInstance.emit('raceModeUpdate', { mode });
    res.json({ message: `Race mode updated to ${mode}.`, currentRace: result });
  });

  router.post('/transition-to-next', (req, res) => {
    console.log("Received request to transition to next race...");
    const nextRace = transitionToNextRace();
    if (!nextRace) {
      return res.status(404).json({ error: "No next race found" });
    }
    if (ioInstance) ioInstance.emit('nextRaceActivated', nextRace);
    res.json({ message: "Race transitioned successfully", nextRace });
  });

  router.post('/start', (req, res) => {
    const { duration } = req.body || {};
    const raceDuration = devMode ? 60 : duration || 600 || getTimer;
    
    startRaceTimer(
      raceDuration,
      // (remainingTime) => {
      //   if (ioInstance) {
      //     ioInstance.emit('timerUpdate', remainingTime);
      //   }
      // },
      // () => {
      //   if (ioInstance) ioInstance.emit('raceFinished', { message: 'Race over' });
      // }
    );

    res.json({ message: 'Timer started', timer: raceDuration });
  });

  router.post('/lap-completed', (req, res) => {
    const { raceId, driver, lapTime } = req.body;
    if (!raceId || !driver || !lapTime) {
      return res.status(400).json({ error: 'Missing required fields.' });
    }
    lapCompleted(ioInstance, raceId, driver, lapTime);
    res.json({ message: 'Lap recorded successfully.' });
  });

  router.post('/stop', (req, res) => {
    stopRaceTimer();
    res.json({ message: 'Timer stopped' });
  });

  // router.get('/timer', (req, res) => {
  //   const timerValue = getTimer();
  //   res.json({ message: 'Current timer value', timer: timerValue });
  // });

  router.post('/restart', (req, res) => {
    const currentRace = getCurrentRace();
    if (!currentRace) return res.status(404).json({ error: 'No active race to restart.' });

    const { duration } = req.body || {};
    const raceDuration = devMode ? 60 : duration || 600;

    startRaceTimer(
      raceDuration,
      // (remainingTime) => {
      //   if (ioInstance) ioInstance.emit('timerUpdate', remainingTime);
      // },
      // () => {
      //   if (ioInstance) ioInstance.emit('raceFinished', { message: 'Race over' });
      // }
    );

    currentRace.timer = raceDuration;
    res.json({ message: 'Timer restarted', timer: raceDuration });
  });

  router.post('/complete', (req, res) => {
    const completedRace = markRaceAsCompleted();
    if (!completedRace) return res.status(404).json({ error: 'No active race' });

    if (ioInstance) ioInstance.emit('raceCompleted', completedRace);
    res.json({ message: 'Race completed successfully', completedRace });
  });

  router.get('/next', (req, res) => {
    let nextRace = getNextRace() || transitionToNextRace();
    if (!nextRace) return res.status(404).json({ error: 'No upcoming races.' });

    if (nextRace.error) return res.status(400).json({ error: nextRace.error });

    if (ioInstance) ioInstance.emit('nextRaceActivated', nextRace);
    res.json({ message: 'Next race processed.', nextRace });
  });

  router.post("/add-driver", (req, res) => {
    const { raceId, driver } = req.body;

    if (!raceId || !driver) {
        return res.status(400).json({ error: "Race ID and driver are required." });
    }

    loadRaceSessions();  
    const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
    if (!race) {
        return res.status(404).json({ error: `Race session with ID ${raceId} not found.` });
    }

    if (race.drivers.includes(driver)) {
        return res.status(400).json({ error: `Driver ${driver} is already in race ${raceId}.` });
    }

    race.drivers.push(driver);
    saveRaceSessions();

    return res.status(200).json({ message: `Driver ${driver} added to race ${raceId}.` });
});

  return router;
}