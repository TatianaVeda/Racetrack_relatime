//backend/src/routes/leaderboard.js

const express = require('express');
const { resetLeaderboard, addLap, getLeaderboard } = require('../models/leaderboard');
<<<<<<< HEAD
/* 
unction getLeaderboard() {
  return leaderboard.map((item) => ({
    driver: item.driver,
    car: item.car,
    bestLap: Math.min(...item.lapTimes),
  }));
}*/
 
=======

>>>>>>> origin/main
const router = express.Router();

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

<<<<<<< HEAD
module.exports = router;
=======
module.exports = router;
>>>>>>> origin/main
