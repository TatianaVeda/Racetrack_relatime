//backend/src/routes/leaderboard.js

const express = require('express');
//const { resetLeaderboard, addLap, getLeaderboard } = require('./leaderboard');

let leaderboard = [];

function resetLeaderboard() {
  leaderboard = [];
}

function addLap(driver, car, lapTime) {
  const entry = leaderboard.find((item) => item.driver === driver && item.car === car);
  if (entry) {
    entry.lapTimes.push(lapTime);
  } else {
    leaderboard.push({ driver, car, lapTimes: [lapTime] });
  }
  return leaderboard.find((item) => item.driver === driver && item.car === car);
}

function getLeaderboard() {
  return leaderboard.map((item) => ({
    driver: item.driver,
    car: item.car,
    bestLap: Math.min(...item.lapTimes),
  }));
}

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

module.exports = router;