const express = require('express');
const router = express.Router();
import timer from '../utils/timers.js';

router.get('/race-countdown', (req, res) => {
  const currentTime = timer.getTimer();
  res.json({ timer: currentTime });
});

module.exports = router;