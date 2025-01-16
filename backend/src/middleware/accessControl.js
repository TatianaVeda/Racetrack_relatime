//accessControl.js

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failedAttempts = {}; //failed attemtps per ip

const accessControlMiddleware = (requiredKey) => {
  return async (req, res, next) => {

    const accessKey = req.headers['x-access-key']; // get the access key from the request headers
    const clientIP = req.ip; // get the client's ip address

    console.log(`Access Control Middleware: Checking Access Key: ${req.originalUrl}`);

    if (!(clientIP in failedAttempts)) {
      failedAttempts[clientIP] = 0; //always inisialised as 0
    }

    if (!accessKey) { //missing key
      console.warn(`Access key missing from client: ${clientIP}`);
      await delay(2000); // delay for 2 seconds
      return res.status(401).json({ error: 'Access key is missing.' });
    }

    if (accessKey !== requiredKey) { //invalid key
      failedAttempts[clientIP] += 1; //safe increment
      const delayMs = failedAttempts[clientIP] * 100; //dynamic delay

      console.log(`Failed attempts from ${clientIP}: ${failedAttempts[clientIP]}`);
      await delay(delayMs); 
      return res.status(403).json({ error: 'Invalid access key.' });
    }

    if (failedAttempts[clientIP]) {
      delete failedAttempts[clientIP];
    }

    next(); //valid key
  };
};

// a utility to apply middleware to specific routes
const accessControl = (app, routeConfigs) => {
  for (const [route, { key, routes }] of Object.entries(routeConfigs)) {
    app.use(route, accessControlMiddleware(key), routes);
  }
};

module.exports = { accessControlMiddleware, accessControl };