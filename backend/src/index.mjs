//racetrack/backend/src/.mjs';

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { createServer } from 'http';

import cors from 'cors'; //fronend requests to backend
import path from "path";
import { fileURLToPath } from "url";
import { initSocket } from "./sockets/socketServer.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = initSocket(server);

console.log("WebSocket initialized:", io ? "Ready" : "Not initialized");

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["x-access-key", "Content-Type", "Authorization"],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

import { accessControl } from './middleware/accessControl.mjs';
import frontDeskRoutes from './routes/frontDesk.mjs';
import { createRaceControlRouter } from './routes/raceControl.mjs';
import { leaderboardRoutes } from './routes/leaderboard.mjs';
import { lapLineTrackerRoutes } from './routes/lapLineTracker.mjs';
import { updateRaceMode, getNextRace } from './models/raceSessions.mjs';

if (!process.env.FRONT_DESK_KEY || !process.env.RACE_CONTROL_KEY || !process.env.LAP_LINE_TRACKER_KEY) {
  console.error("ERROR: Missing environment variables. Check .env file.");
  process.exit(1);
}

const devMode = process.env.DEV_MODE === "true";

const frontDeskKey = process.env.FRONT_DESK_KEY;
const raceControlKey = process.env.RACE_CONTROL_KEY;
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY;

if (!frontDeskKey || !raceControlKey || !lapLineTrackerKey) {
  console.error("ERROR: One or more required environment variables are missing.");
  process.exit(1);
}

console.log("Backend Loaded Keys:", { frontDeskKey, raceControlKey, lapLineTrackerKey });
console.log('Backend DEV_MODE:', devMode);

app.use("/race/front-desk", accessControl(frontDeskKey), frontDeskRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race/race-control', accessControl(raceControlKey), createRaceControlRouter(devMode));
app.use('/race/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/race-flag', updateRaceMode);

const frontendPath = path.join(__dirname, "../../frontend/build");
app.use(express.static(frontendPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
console.log(`Server running at http://localhost:${PORT}`);
});
