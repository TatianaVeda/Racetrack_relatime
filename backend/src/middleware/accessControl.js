//accessControl.js

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failedAttempts = {}; //failed attemtps per ip

const accessControlMiddleware = (requiredKey) => {
  return async (req, res, next) => {

    const accessKey = req.headers['x-access-key']; // get the access key from the request headers
    const clientIP = req.ip; // get the client's ip address

    /* console.log(`Access Control Middleware: Checking Access Key: ${req.originalUrl}`);

    if (!(clientIP in failedAttempts)) {
      failedAttempts[clientIP] = 0; //always inisialised as 0
    } */
       
    console.log('Access Control Middleware: Checking Access Key...');
    console.log('Received Key:', accessKey);
    console.log('Expected Key:', requiredKey);
    
    if (!Object.hasOwn(failedAttempts, clientIP)) { //property checks
      failedAttempts[clientIP] = 0;
    }  

    if (!accessKey) { //missing key
      console.warn(`Access key missing from client: ${clientIP}`);
      await delay(2000); // delay for 2 seconds
      return res.status(401).json({ error: 'Access key is missing.' });
    }

    if (accessKey !== requiredKey) { //invalid key
      console.warn(`Access denied for client: ${clientIP}. Received: ${accessKey}, Expected: ${requiredKey}`);
      failedAttempts[clientIP] += 1; //safe increment
      const delayMs = failedAttempts[clientIP] * 100; //dynamic delay

      console.log(`Failed attempts from ${clientIP}: ${failedAttempts[clientIP]}`);
      await delay(delayMs); 
      return res.status(403).json({ error: 'Invalid access key.' });
    }

    if (failedAttempts[clientIP]) {
      delete failedAttempts[clientIP];
    }
    
    console.log(`Access granted for client: ${clientIP}`);
    next(); //valid key
  };
};

// a utility to apply middleware to specific routes
const accessControl = (app, routeConfigs) => {
  for (const [route, { key, routes }] of Object.entries(routeConfigs)) {
    console.log(`Setting up access control for route: ${route}, key: ${key}, routes: ${routes}`);
    if (!key || !routes) {
      throw new Error(`Missing key or routes for route: ${route}`);
    }
    app.use(route, accessControlMiddleware(key), routes);
  }
};

module.exports = { accessControlMiddleware, accessControl };