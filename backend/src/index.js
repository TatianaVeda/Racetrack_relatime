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
import { Server } from 'socket.io';
import { initSocket, getSocketInstance } from './sockets/socketServer.js';
import { lapCompleted } from './sockets/raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from './utils/timer.js';
import cors from 'cors';

import {
  getAllRaceSessions,
  assignCarsToDrivers,
  deleteRaceSession,
  addRaceSession,
  editRaceSession,
  loadRaceSessions,
  setCurrentRace,
  getCurrentRace,
  updateRaceMode,
  updateRaceStatus,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
  raceSessions,
  getRaceById } from './models/raceSessions.js';

const app = express();
const server = createServer(app);

initSocket(server);
const ioInstance = getSocketInstance();

if (!ioInstance) {
  console.error("Failed to initialize WebSocket.");
  process.exit(1);
}

//Create WebSocket-server
const corsOptions = {
  cors: {
    //'*' || process.env.REACT_APP_API_URL,   devMode ?:
    origin: ["http://localhost:3000", "*"],  //process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
    credentials: true,
  },
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log("WebSocket initialized:", ioInstance ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
//import { attachSocketIO as attachSocketIOLeaderboard } from './src/models/leaderboard.js';
import { leaderboardRoutes } from './routes/leaderboard.js';
import {lapLineTrackerRoutes} from './routes/lapLineTracker.js';
//import { updateRaceMode, getNextRace } from './models/raceSessions.js';


const devMode = process.env.DEV_MODE === 'true'; 
/* if (!process.env.REACT_APP_FRONT_DESK_KEY || !process.env.REACT_APP_RACE_CONTROL_KEY || !process.env.LAP_LINE_TRACKER_KEY) {
  console.error("ERROR: Missing environment variables. Check .env file.");
  process.exit(1);
}  
 */

/* attachSocketIOLeaderboard(ioInstance);
attachSocketIOLapLineTracker(ioInstance);
attachSocketIORaceSessions(ioInstance);
attachSocketIORaceControl(ioInstance);
attachSocketIOFrontDesk(ioInstance); */

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';

if (!frontDeskKey || !raceControlKey || !lapLineTrackerKey) {
  console.error("ERROR: One or more required environment variables are missing.");
  process.exit(1);
}
console.log("Backend Loaded Keys:", { frontDeskKey, raceControlKey, lapLineTrackerKey });
console.log('Backend DEV_MODE:', devMode);

//const raceControlRoutes = createRaceControlRouter(devMode);
//switching between dev/prod:
/*if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.resolve(process.cwd(), '../frontend/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(process.cwd(), '../frontend/build', 'index.html')), (err) => {
      if (err) {
        console.error("Failed to load index.html:", err);
        res.status(500).send("Frontend build not found.");
      }}
  })
    };*/

const isProduction = process.env.NODE_ENV === "production"; 
const frontendPath = isProduction
     ? path.resolve(__dirname, '../../frontend/public')   //(__dirname, '../frontend/src/pages')
     : path.resolve(__dirname, '../../frontend/build');// path.join(__dirname, '../frontend/build');
app.use(express.static(frontendPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) {
      console.error("Failed to load index.html:", err);
      res.status(500).send("Frontend build not found.");
    }
  });
}); 
//app.get('/races', (req, res) => res.json(raceSessions()));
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


