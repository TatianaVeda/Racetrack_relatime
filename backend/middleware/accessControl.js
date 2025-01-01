//accessControl.js

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const accessControl = (requiredKey) => {
  return async (req, res, next) => {
    const accessKey = req.headers['x-access-key']; // get the access key from the request headers

    if (!accessKey) { //missing key
      await delay(2000); // delay for 2 seconds
      return res.status(401).json({ error: 'Access key is missing.' });
    }

    if (accessKey !== requiredKey) { //invalid key
      await delay(2000); 
      return res.status(403).json({ error: 'Invalid access key.' });
    }

    next(); //valid key
  };
};

module.exports = accessControl;
