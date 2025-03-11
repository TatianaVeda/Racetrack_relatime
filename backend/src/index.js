//racetrack/backend/src/index.js  

// ESM modules

import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
console.log("Loaded environment variables:", process.env);
//dotenv.config(); 
//import 'dotenv/config';
import path from 'path';
import express from 'express';
import http from 'http';
//import { Server } from 'socket.io';
import { initSocket } from './sockets/socketServer.js';
import cors from 'cors';

import { fileURLToPath } from 'url';

import {
  getAllRaceSessions,
  assignCarsToDrivers,
  deleteRaceSession,
  editRaceSession,
  loadRaceSessions,
  setCurrentRace,
  getCurrentRace,
  updateRaceMode,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
} from './models/raceSessions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const server = http.createServer(app);

//Create WebSocket-server
const corsOptions = {
  cors: {
    origin: '*', //|| 'http://localhost:8080',  , rocess.env.REACT_APP_API_URL, 'http://localhost:8080',  devMode ?:
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
    credentials: true,
  },
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const io = initSocket(server);
console.log("WebSocket initialized:", io ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
//import { lapCompleted } from './src/sockets/raceControl.js';
import frontDeskRoutes from './routes/frontDesk.js';
import { createRaceControlRouter} from './routes/raceControl.js';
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

/* attachSocketIOLeaderboard(io);
attachSocketIOLapLineTracker(io);
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOFrontDesk(io); */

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
/* if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
} */
//app.use(express.static(path.join(__dirname, '../frontend/public')));(__dirname, '../frontend/src/pages')
const frontendPath = path.resolve(process.cwd(), '../frontend/build');// path.join(__dirname, '../frontend/build');
app.use(express.static(frontendPath));
app.get('*', (req, res) => {
  res.sendFile(path.resolve(frontendPath, 'index.html'), (err) => {
    if (err) {
      console.error("Failed to load index.html:", err);
      res.status(500).send("Frontend build not found.");
    }
  });
});
//app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/race/front-desk', accessControl(frontDeskKey), frontDeskRoutes ); //router
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race/race-control', accessControl(raceControlKey), createRaceControlRouter);
app.use('/race/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/next-race', getNextRace);
// handling POST‑request to ../race-flag updating
app.use('/race-flag', updateRaceMode );//updateRaceMode  


// send messages, events by Socket.IO
/* io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
 */
  /* socket.on("createRace", (data) => {
    const newSession = addRaceSession(data?.sessionName || '');
     newSession = { // create a new session object
      id: getAllRaceSessions().length + 1, // generate a unique ID
      sessionName,
      cars: [],
      //assigments: [ { carNumber, driver }],  
      status: 'pending',
    };
    //races.push(newRace);
    //io.emit("raceAdded", newSession); 
  }); */ 
/* 
  socket.on("editCar", ({ raceId, index, newNumber, newDriver }) => {
    const race = race.find((r) => r.id === raceId);
    if (!race) return;
    if (index < 0 || index >= race.cars.length) return;
    race.cars[index].number = newNumber;
    race.cars[index].driver = newDriver;
    //io.emit("raceUpdated", race);
  });

  socket.on("deleteRace", ({ raceId }) => {
    const deleted = deleteRaceSession(raceId);
    if (!deleted) {
      //socket.emit('errorMsg', `Race ${raceId} not found`);
    }
    /* races = races.filter((r) => r.id !== raceId);
    io.emit("raceDeleted", { raceId }); 

   //bulk-assign
   socket.on('assignCars', ({ raceId, assignments }) => {
    // assignments = [{carNumber, driver}, ...]
    const updated = assignCarsToDrivers(raceId, assignments);
    if (updated.error) {
      socket.emit('errorMsg', updated.error);
    }
     io.emit("raceUpdated", session);
  });

  socket.on("startRace", () => {
    console.log("Received startRace event");
    //io.emit("raceStarted", { message: "Race has started!" });
  });

   socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  }); 

  socket.on('changeRaceMode', (mode) => {
    const result = updateRaceMode(mode); 
    //if (currentRace) {
      //currentRace.mode = mode; 
      if (result.error) {
        socket.emit('error', { message: result.error });
      } else {
      console.log(`Changing RaceMode from client, to: ${mode}`);
      //io.emit("raceModeUpdate", { mode });  //raceModeUpdate         
       }
    });    
 
     //handleChangeMode
  socket.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    //io.emit('timerUpdate', { remainingTime: duration });
  });

  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const next = transitionToNextRace(); // например, в raceSessions.js
  if (next.error) {
    //socket.emit('errorMsg', next.error);
  } else {
    //io.emit('nextRaceActivated', next);
  }    
  });
  
   socket.on('finishRace', () => {
    console.log("Race finished!");
    //io.emit("raceCompleted", { message: "Race is finished!" });
  });

  socket.on('lapCompleted', (data) => {
    const { raceId, driver, car, lapTime } = data;
    lapCompleted(io, raceId, driver, car, lapTime);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });*/
 

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log("ENV PORT:", process.env.PORT);
});
