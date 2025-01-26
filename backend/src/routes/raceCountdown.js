const express = require('express');
const router = express.Router();
const timer = require('../utils/timer');

router.get('/race-countdown', (req, res) => {
  const currentTime = timer.getTimer();
  res.json({ timer: currentTime });
});

module.exports = router;