<<<<<<< HEAD
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failedAttempts = {}; // Track failed attempts per IP

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
//app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);

const accessControl = (requiredKey) => {
  return async (req, res, next) => {
    const accessKey = req.headers['x-access-key']; // Access key from headers
    const clientIP = req.ip; // Client's IP address

    console.log('Access Control Middleware: Checking Access Key...');

    if (!failedAttempts[clientIP]) {
      failedAttempts[clientIP] = 0; // Initialize failed attempts
    }

    if (!accessKey) { // Handle missing key
      await delay(2000); // Delay for 2 seconds
      return res.status(401).json({ error: 'Access key is missing.' });
    }

    if (accessKey !== requiredKey) { // Handle invalid key
      failedAttempts[clientIP] += 1;

      const delayMs = Math.min(failedAttempts[clientIP] * 100, 5000); // Cap delay at 5 seconds
      console.log(`Failed attempts from ${clientIP}: ${failedAttempts[clientIP]}`);
      await delay(delayMs);
=======
//accessControl.js

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failedAttempts = {}; //failed attemtps per ip

const accessControl = (requiredKey) => {
  return async (req, res, next) => {

    console.log('Access Control Middleware Active');

    // Log the required key and provided key
    console.log('Required Key:', requiredKey);
    console.log('Provided Key:', req.headers['x-access-key']);

    const accessKey = req.headers['x-access-key']; // get the access key from the request headers
    const clientIP = req.ip; // get the client's ip address

    console.log('Access Control Middleware: Checking Access Key...');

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
>>>>>>> df67319 (moved backend to one folder (again :)), now backend log seems to look for accesskey)
      return res.status(403).json({ error: 'Invalid access key.' });
    }

    if (failedAttempts[clientIP]) {
<<<<<<< HEAD
      delete failedAttempts[clientIP]; // Reset failed attempts on success
    }

    next(); // Continue to the next middleware/handler
=======
      delete failedAttempts[clientIP];
    }

    next(); //valid key
>>>>>>> df67319 (moved backend to one folder (again :)), now backend log seems to look for accesskey)
  };
};

module.exports = accessControl;
