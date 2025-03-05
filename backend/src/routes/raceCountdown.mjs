import express from 'express';
const router = express.Router();
import timer from '../utils/timer.mjs';

router.get('/race-countdown', (req, res) => {
  const currentTime = timer.getTimer();
  res.json({ timer: currentTime });
});

module.exports = router;