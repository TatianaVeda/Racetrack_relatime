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

//console.log("WebSocket initialized:", ioInstance ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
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
//console.log('Backend DEV_MODE:', devMode);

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
// handling POST‑request to ../race-flag updating
app.use('/race-flag', updateRaceMode );//updateRaceMode  


const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Running in ${process.env.NODE_ENV || "development"} mode`);
});

console.log("Loaded race sessions on server start:", getAllRaceSessions());

ioInstance.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
 
 /* ioInstance.on("addRace", (data) => {
    const newSession = addRaceSession(data?.sessionName || '');
     newSession = { // create a new session object
      id: getAllRaceSessions().length + 1, // generate a unique ID
      sessionName,
      //cars: [],
      assigments: [ { carNumber, driver }],  
      status: 'pending',
    };
    races.push(newRace);
    ioInstance.emit("raceAdded", newSession); 
  });  
   ioInstance.on("createRace", () => {
    const newRace = {
      id: races.length + 1,
      cars: [],
      status: "pending",
    };
    races.push(newRace);
    // send updated list of races
   // ioInstance.emit("raceAdded", newRace);
  });
 
  ioInstance.on("editCar", ({ raceId, index, newNumber, newDriver }) => {
    const race = race.find((r) => r.id === raceId);
    if (!race) return;
    if (index < 0 || index >= race.cars.length) return;
    race.cars[index].number = newNumber;
    race.cars[index].driver = newDriver;
    //ioInstance.emit("raceUpdated", race);
  });

  ioInstance.on("deleteRace", ({ raceId }) => {
    const deleted = deleteRaceSession(raceId);
    if (!deleted) {
      //socket.emit('errorMsg', `Race ${raceId} not found`);
    }
     races = races.filter((r) => r.id !== raceId);
    ioInstance.emit("raceDeleted", { raceId }); 
    });*/

   //bulk-assign
  //  socket.on('assignCars', ({ raceId, assignments }) => {
  //  assignments = assignments.map(({ carNumber, driver }) => ({ carNumber, driver }));
  //  const updated = assignCarsToDrivers(raceId, assignments);
  //  //car = { number: carNumber, driver: '' }; 
  //  if (updated.error) {
  //     socket.emit('errorMsg', updated.error);
  //   }
  //    //ioInstance.emit("raceUpdated", session);
  // });

  // socket.on("startRace", () => {
  //   console.log("Received startRace event");
  //   //ioInstance.emit("raceStarted", { message: "Race has started!" });
  // });

  socket.on('updateNeeded', () => {    
    ioInstance.emit('raceUpdated', { races: getAllRaceSessions() });
  }); 

  socket.on('changeRaceMode', (mode) => {
    console.log(`Changing RaceMode from client, to: ${mode}`);
    const result = updateRaceMode(mode);
    if (!result.error) {
      ioInstance.emit("raceModeUpdate", { mode });
    }
  });
       
     //handleChangeMode
     /*  ioInstance.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    ioInstance.emit('timerUpdate', { remainingTime: duration });
     }); */

  socket.on('lapCompleted', (data) => {
    const { raceId, car, driver, lapTime } = data;
    lapCompleted(ioInstance, raceId, car, driver, lapTime);
    });

  socket.on("requestLeaderboard", () => {
      console.log("Leaderboard requested...");
      socket.emit("leaderboardFetched", getLeaderboard());
  });

  socket.on("raceEndedMessage", (data) => {
    console.log("Race Ended Event:", data);
    socket.emit("raceEndedMessage", data);
  });

  socket.on('updateNeeded', () => {
    ioInstance.emit('raceUpdated', { races: getAllRaceSessions() });
    });
  
  socket.on('stop-timer', (data) => {
      try {
        const raceId = Number(data?.raceId);
        console.log(`Stopping timer for race ${raceId}`);
    
        if (!raceId) {
          console.error('No race ID provided');
          return;
        }
    
        stopRaceTimer(ioInstance);
        stopLapTimer(ioInstance);
    
        // Update race status and get next race
        const updatedRace = updateRaceStatus(raceId, 'finished');
        
        // Emit events in correct order
        ioInstance.emit('timer-update', { isRunning: false });
        ioInstance.emit('raceFinished', { raceId });
        
        // Get available races after status update
        const availableRaces = getAllRaceSessions().filter(r => r.status === 'pending');
        //console.log('Available races after finish:', availableRaces);
        
        if (availableRaces.length > 0) {
          ioInstance.emit('nextRaceActivated', availableRaces[0]);
        }
        
        // Notify all clients of updated race list
        ioInstance.emit('racesUpdated', getAllRaceSessions());
    
      } catch (error) {
        console.error('Error in stop-timer handler:', error);
      }
  });
      
  socket.on('debug-reset-races', () => {
    console.log('Resetting all race statuses to pending');
    const resetRaces = resetRaceStatuses();
    ioInstance.emit('racesUpdated', resetRaces);
    socket.emit('initialRaceData', {
      races: resetRaces,
      currentRace: resetRaces[0] || null,
      nextRace: resetRaces[1] || null
    });
  });
  
  socket.on('start-timer', (data) => {
    try {
      const { raceId, raceDuration } = data;
      const race = getRaceById(Number(raceId));
      
      if (race) {
        updateRaceStatus(raceId, 'started');
        startRaceTimer(ioInstance, raceDuration);
        startLapTimer(ioInstance);
        
        ioInstance.emit("timer-update", { isRunning: true });
        ioInstance.emit("currentRaceUpdated", { ...race, status: 'started' });
      }
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  });

  socket.on('start-lap-timer', () => {
    console.log('Lap timer started');
    //startLapTimer(ioInstance);
  });

  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const nextRace = transitionToNextRace();
  if (nextRace.error) {
    //socket.emit('errorMsg', next.error);
  } else {
    ioInstance.emit('nextRaceActivated', nextRace);
  }    
  });
  
/*   socket.on('raceFinished', () => {
    markRaceAsCompleted(mode)
    console.log("Race finished!");
    ioInstance.emit("raceCompleted", { message: "Race is finished!" });
  }); */
  socket.on('finishRace', () => {
    console.log("Race finished!");
    ioInstance.emit("raceCompleted", { message: "Race is finished!" });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});