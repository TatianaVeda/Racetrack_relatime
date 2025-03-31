// backend/src/middleware/accessControl.js

/**
 * Middleware to validate an access key against the expected value
 * @param {string} expectedKey - The correct access key that should be provided
 * @returns {Function} Express middleware function
 */
export function accessControl(expectedKey) {
  if (!expectedKey) {
    console.error('Expected key is not defined in accessControl middleware');
    return (req, res, next) => {
      return res.status(500).json({ error: 'Server authentication configuration error' });
    };
  }

  return (req, res, next) => {
    const receivedKey = req.headers['x-access-key']; // get the access key from the request headers
    const clientIP = req.ip || req.connection.remoteAddress;
    
    console.log(`Checking Access Control for: ${req.originalUrl}`);
    
    // If no key is provided
    if (!receivedKey) {
      console.error(`Access key missing from request from ${clientIP}`);
      return res.status(401).json({ error: 'Access key is missing' });
    }
    
    // If key is incorrect
    if (String(receivedKey).trim() !== String(expectedKey).trim()) {
      console.error(`Invalid access key received from ${clientIP}`);
      
      // Introduce 500ms delay for incorrect keys to prevent brute force attacks
      setTimeout(() => {
        return res.status(403).json({ error: 'Invalid access key' });
      }, 500);
      
      return;
    }
    
    // Valid key
    console.log(`Access granted for client: ${clientIP}`);
    next();
  };
}

//{accessControl};

// a utility to apply middleware to specific routes
/* const accessControl = (app, routeConfigs) => {
  for (const [route, { key, routes }] of Object.entries(routeConfigs)) {
    console.log(`Setting up access control for route: ${route}, key: ${key}, routes: ${routes}`);
    if (!key || !routes) {
      throw new Error(`Missing key or routes for route: ${route}`);
    }
    app.use(route, accessControlMiddleware(key), routes); */

  