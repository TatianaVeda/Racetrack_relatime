// backend/src/middleware/accessControl.js

 export function accessControl(expectedKey) {

  return (req, res, next) => {
    const receivedKey = req.headers['x-access-key']; // get the access key from the request headers
    //const clientIP = req.ip || req.connection.remoteAddress;
    console.log(`Checking Access Control for: ${req.originalUrl}`);
    console.log('Received Key:', receivedKey);
    console.log('Expected Key:', expectedKey);
    /*  */
    
    if (!receivedKey) { //property checks
      console.error('Access key is missing.');
      return res.status(400).json({ error: 'Access key is missing.' });
    }  

    if (String(receivedKey) !== String(expectedKey)) {
      console.error(`Invalid access key. Received: ${receivedKey}`);
      return res.status(403).json({ error: 'Invalid access key.' });
    }
    
    console.log(`Access granted for client: ${clientIP}`);
    next(); //valid key
  };
};