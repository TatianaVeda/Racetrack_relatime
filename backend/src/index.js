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
import { initSocket } from './sockets/socketServer.js';
import { lapCompleted } from './sockets/raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from './utils/timers.js';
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
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
} from './models/raceSessions.js';

const app = express();
const server = createServer(app);
const io = initSocket(server);

//Create WebSocket-server
const corsOptions = {
  cors: {
    //'*', || 'http://localhost:8080',  , rocess.env.REACT_APP_API_URL,   devMode ?:
    origin: ["http://localhost:3000", "*"],  //process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
    credentials: true,
  },
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log("WebSocket initialized:", io ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
//import { lapCompleted } from './src/sockets/raceControl.js';
//import frontDeskRoutes from './routes/frontDesk.js';
//import { createRaceControlRouter} from './routes/raceControl.js';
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
//app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));frontDeskRoutes
app.use('/race/front-desk', accessControl(frontDeskKey)); //router
app.use('/race/race-control', accessControl(raceControlKey));//createRaceControlRouter
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/next-race', getNextRace);
// handling POST‑request to ../race-flag updating
app.use('/race-flag', updateRaceMode );//updateRaceMode  

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Running in ${process.env.NODE_ENV || "development"} mode`);
});

// send messages, events by Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
 
 /* io.on("addRace", (data) => {
    const newSession = addRaceSession(data?.sessionName || '');
     newSession = { // create a new session object
      id: getAllRaceSessions().length + 1, // generate a unique ID
      sessionName,
      //cars: [],
      assigments: [ { carNumber, driver }],  
      status: 'pending',
    };
    races.push(newRace);
    io.emit("raceAdded", newSession); 
  });  
   io.on("createRace", () => {
    const newRace = {
      id: races.length + 1,
      cars: [],
      status: "pending",
    };
    races.push(newRace);
    // send updated list of races
   // io.emit("raceAdded", newRace);
  });
 
  io.on("editCar", ({ raceId, index, newNumber, newDriver }) => {
    const race = race.find((r) => r.id === raceId);
    if (!race) return;
    if (index < 0 || index >= race.cars.length) return;
    race.cars[index].number = newNumber;
    race.cars[index].driver = newDriver;
    //io.emit("raceUpdated", race);
  });

  io.on("deleteRace", ({ raceId }) => {
    const deleted = deleteRaceSession(raceId);
    if (!deleted) {
      //socket.emit('errorMsg', `Race ${raceId} not found`);
    }
     races = races.filter((r) => r.id !== raceId);
    io.emit("raceDeleted", { raceId }); 
    });*/

   //bulk-assign
  socket.on('assignCars', ({ raceId, assignments }) => {
    assignments = assignments.map(({ carNumber, driver }) => ({ carNumber, driver }));
    const updated = assignCarsToDrivers(raceId, assignments);
    car = { number: carNumber, driver: '' }; 
    if (updated.error) {
        socket.emit('errorMsg', updated.error);
      }
      //io.emit("raceUpdated", session);
  });

  socket.on("startRace", () => {
    console.log("Received startRace event");
    io.emit("raceStarted", { message: "Race has started!" });
  });

  socket.on('updateNeeded', () => {
    //io.emit('raceUpdated', { races: getAllRaceSessions() });
  }); 

  socket.on('changeRaceMode', (mode) => {
    //const result = updateRaceMode(mode); 
    /* if (currentRace) {
      currentRace.mode = mode;}  */
      console.log(`Changing RaceMode from client, to: ${mode}`);
      io.emit("raceModeUpdate", { mode });  //raceModeUpdate         
      /*  if (result.error) {
        io.emit('error', { message: result.error });
      } */
  });
      
 
     //handleChangeMode
     /*  io.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    io.emit('timerUpdate', { remainingTime: duration });
     }); */
  function handleLapCompleted(data) {
    console.log("lapCompleted event received!", data);
    lapCompleted(io, data.raceId, data.car, data.driver, data.lapTime);
     }
     socket.emit("lapCompleted", { status: "received" });
     //socket.on("lapCompleted", handleLapCompleted);
     socket.off("lapCompleted", handleLapCompleted); 
     
  socket.on('lap-completed', () => {
      stopLapTimer(io);
      startLapTimer(io);
    });
    
  socket.on('lapCompleted', (data) => {
    const { raceId, car, driver, lapTime } = data;
    lapCompleted(io, raceId, car, driver, lapTime);
    });

  socket.on("requestLeaderboard", () => {
    console.log("Leaderboard requested...");
    socket.emit("leaderboardFetched", getLeaderboard());
  });

  socket.on("raceEndedMessage", (data) => {
    console.log("Race Ended Event:", data);
    socket.emit("raceEndedMessage", data);
  });

  socket.on("startRace", () => {
    console.log("Received startRace event");
    io.emit("raceStarted", { message: "Race has started!" });
  });

  socket.on('updateNeeded', () => {
    io.emit('raceUpdated', { races: getAllRaceSessions() });
  });  

  socket.on('stop-timer', (io) => {
    console.log("Received stop-timer event");
    stopRaceTimer(io);
    stopLapTimer(io);
  });

  socket.on('start-timer', (raceDuration) => {
    startRaceTimer(io, raceDuration)
  });

  socket.on('start-lap-timer', () => {
    console.log('Lap timer started');
    startLapTimer(io);
  });

  socket.on('lap-completed', () => {
    stopLapTimer(io);
    startLapTimer(io);
  });


  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const nextRace = transitionToNextRace(); // например, в raceSessions.js
    if (nextRace.error) {
      //socket.emit('errorMsg', next.error);
    } else {
      io.emit('nextRaceActivated', nextRace);
    }    
  });
  
/*   socket.on('raceFinished', () => {
    markRaceAsCompleted(mode)
    console.log("Race finished!");
    io.emit("raceCompleted", { message: "Race is finished!" });
  }); */
  socket.on('finishRace', () => {
    console.log("Race finished!");
    io.emit("raceCompleted", { message: "Race is finished!" });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

