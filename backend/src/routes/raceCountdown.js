const express = require('express');
const router = express.Router();
const raceTimer = require('../utils/timers.js');

router.get('/race-countdown', (req, res) => {
  const currentTime = raceTimer.getTimer();
  res.json({ raceTimer: currentTime });
});

module.exports = router;