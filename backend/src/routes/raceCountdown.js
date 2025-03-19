import express from 'express';
const router = express.Router();
import { getTimer } from '../utils/timers.js';

router.get('/race-countdown', (req, res) => {
  const currentTime = getTimer();
  res.json({ raceTimer: currentTime });
});

export default router;