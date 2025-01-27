// backend/src/middleware/accessControl.js

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failedAttempts = {}; // Store failed attempts per IP.

function accessControl(expectedKey) {
  return (req, res, next) => {
      console.log('DEBUG: Access Control triggered.');
      console.log('DEBUG: Received Key:', req.headers['x-access-key']);
      console.log('DEBUG: Expected Key:', expectedKey);

      const receivedKey = req.headers['x-access-key'];
      if (!receivedKey) {
          console.error('DEBUG: Access key missing.');
          return res.status(400).json({ error: 'Access key is missing.' });
      }

      if (receivedKey !== expectedKey) {
          console.error(`DEBUG: Invalid access key. Received: ${receivedKey}`);
          return res.status(403).json({ error: 'Invalid access key.' });
      }

      console.log('DEBUG: Access granted.');
      next();
  };
}

module.exports = { accessControl };

