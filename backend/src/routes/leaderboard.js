//backend/src/routes/leaderboard.js

import { Router } from 'express';
import { resetLeaderboard, getLeaderboard } from '../models/leaderboard.js';
import { addLap } from '../models/lapLineTracker.js';

const router = Router();
router.post('/reset', (req, res) => {
  resetLeaderboard();
  res.json({ message: 'Leaderboard has been reset.' });
});

router.post('/add-lap', (req, res) => {
  const { driver, car, lapTime } = req.body;

  if (!driver || !car || lapTime == null) {
    return res.status(400).json({ error: 'Driver, car, and lapTime are required.' });
  }

  const updatedEntry = addLap(driver, car, lapTime);
  res.json({ message: 'Lap time added successfully.', updatedEntry });
});

router.get('/', (req, res) => {
  const leaderboard = getLeaderboard();
  res.json({ message: 'Leaderboard fetched successfully.', leaderboard });
});

export { router as leaderboardRoutes };