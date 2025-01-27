// backend/src/middleware/accessControl.js

function accessControl(expectedKey) {
    return (req, res, next) => {
        const receivedKey = req.headers['x-access-key'];
        console.log('DEBUG: Received Key:', req.headers['x-access-key']);
        console.log('DEBUG: Expected Key:', expectedKey);        
        
      if (!receivedKey) {
        console.error('Access key is missing.');
        return res.status(400).json({ error: 'Access key is missing.' });
      }
  
      if (String(receivedKey) !== String(expectedKey)) {
        console.error(`Invalid access key. Received: ${receivedKey}`);
        return res.status(403).json({ error: 'Invalid access key.' });
      } 
  
      console.log('Access granted.');
      next();
    };
  }
  
  module.exports = { accessControl };
  