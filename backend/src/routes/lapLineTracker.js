const express = require('express');
const router = express.Router();

// Простая обработка запросов для Lap Line Tracker
router.get('/', (req, res) => {
  res.json({ message: 'Lap Line Tracker Interface' });
});

// router.post('/some-action', (req, res) => {
//   res.json({ message: 'Action performed!' });
// });

module.exports = router;