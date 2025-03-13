// backend/src/middleware/accessControl.js

export function accessControl(expectedKey) {
  return (req, res, next) => {
    const receivedKey = req.headers["x-access-key"];
    console.log(`Checking Access Control for: ${req.originalUrl}`);
    console.log(`Expected Key: ${expectedKey}`);
    console.log(`Received Key: ${receivedKey}`);

    if (!receivedKey) {
      console.error("Access Denied: No key provided");
      return res.status(400).json({ error: "Access key is missing." });
    }

    if (String(receivedKey) !== String(expectedKey)) {
      console.error(`Access Denied: Invalid key. Received: ${receivedKey}`);
      return res.status(403).json({ error: "Access Denied: Invalid key" });
    }

    console.log("Access Granted!");
    next();
  };
}

  