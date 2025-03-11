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

 //{accessControl};

// a utility to apply middleware to specific routes
/* const accessControl = (app, routeConfigs) => {
  for (const [route, { key, routes }] of Object.entries(routeConfigs)) {
    console.log(`Setting up access control for route: ${route}, key: ${key}, routes: ${routes}`);
    if (!key || !routes) {
      throw new Error(`Missing key or routes for route: ${route}`);
    }
    app.use(route, accessControlMiddleware(key), routes); */

  