//racetrack/backend/src/index.js
// ESM modules
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
//dotenv.config(); 
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
//dotenv.config({ path: path.resolve(__dirname, '../.env') });
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
console.log("Current working directory:", process.cwd());
console.log("Resolved .env path:", path.resolve(__dirname, '../.env'));

import { createServer } from 'http';
//import { Server } from 'socket.io';
//import { initSocket } from './sockets/socketServer.js';
//import { lapCompleted } from './sockets/raceControl.js';
//import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from './utils/timer.js';
import cors from 'cors';
 
import {
  updateRaceMode,
  getNextRace,
} from './models/raceSessions.js'; 

const app = express();
const server = createServer(app);
//const ioInstance = initSocket(server);

//Create WebSocket-server
const corsOptions = {
  cors: {
    //'*' || process.env.REACT_APP_API_URL,   devMode ?:
    origin: ["*"],  //process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
    credentials: true,
  },
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//console.log("WebSocket initialized:", ioInstance ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
//import { lapCompleted } from './src/sockets/raceControl.js';
//import { attachSocketIO as attachSocketIOLeaderboard } from './src/models/leaderboard.js';
import { leaderboardRoutes } from './routes/leaderboard.js';
import {lapLineTrackerRoutes} from './routes/lapLineTracker.js';
//import { updateRaceMode, getNextRace } from './models/raceSessions.js';

const devMode = process.env.DEV_MODE === 'true'; 

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';

if (!frontDeskKey || !raceControlKey || !lapLineTrackerKey) {
  console.error("ERROR: One or more required environment variables are missing.");
  process.exit(1);
}
console.log("Backend Loaded Keys:", { frontDeskKey, raceControlKey, lapLineTrackerKey });
//console.log('Backend DEV_MODE:', devMode);
 
const frontendPath = path.resolve(__dirname, '../../frontend/build');
app.use(express.static(frontendPath));
app.get('*', (req, res) => {
  res.sendFile(path.resolve(frontendPath, 'index.html'), (err) => {
    if (err) {
      console.error("Failed to load index.html:", err);
      res.status(500).send("Frontend build not found.");
    }
  });
}); 

app.use('/race/front-desk', accessControl(frontDeskKey)); //router
app.use('/race/race-control', accessControl(raceControlKey));//createRaceControlRouter
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/next-race', getNextRace);
app.use('/race-flag', updateRaceMode );//updateRaceMode  

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Running in ${process.env.NODE_ENV || "development"} mode`);
});


