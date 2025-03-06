//racetrack/backend/index.js

import express from 'express'; 
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { initSocket } from './src/sockets/socketServer.js';

const app = express(); 
const server = createServer(app);
const io = initSocket(server);
import dotenv from 'dotenv';
dotenv.config();

//import { join } from 'path';
import cors from 'cors';

const devMode = process.env.DEV_MODE === 'true';
console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

import { accessControl } from './src/middleware/accessControl.js';
import { lapCompleted } from './src/models/lapLineTracker.js';
import { loadRaceSessions, raceSessions } from './src/models/raceSessions.js';
import { getLeaderboard } from "./src/models/leaderboard.js";

const corsOptions = {
  origin: "http://localhost:3000", 
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'], // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'], // allowed HTTP headers
  credentials: true,
};

app.use(cors(corsOptions)); // apply CORS middleware
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

import { attachSocketIO as attachSocketIORaceSessions } from "./src/models/raceSessions.js";
import frontDeskRoutes from './src/routes/frontDesk.js'; // import route modules
import { createRaceControlRouter, attachSocketIO as attachSocketIORaceControl } from './src/routes/raceControl.js';
//const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
import { updateRaceMode } from './src/models/raceSessions.js';

import leaderboardRoutes from './src/routes/leaderboard.js';
import { attachSocketIO as attachSocketIOLeaderboard } from './src/models/leaderboard.js';
import lapLineTrackerRoutes from './src/routes/lapLineTracker.js';
import { attachSocketIO as attachSocketIOLapLineTracker } from './src/models/lapLineTracker.js';
import { getNextRace } from './src/models/raceSessions.js'; 
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from './src/utils/timers.js';
import { connect } from 'http2';

// Attach Socket.IO
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOLeaderboard(io);
attachSocketIOLapLineTracker(io);

console.log('Loading race sessions on startup...');
loadRaceSessions();
//attachSocketIOTimer(io);

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';// access control middleware
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);


//accessControl(app, routeConfigs); */
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/race-flag', updateRaceMode);

// converting ES module path handling
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// using express.static() instead of destructuring `static`
app.use(express.static(path.join(__dirname, '../frontend/public')));

io.on('connection', (socket) => { // test real-time communication
  console.log('Client connected:', socket.id);
  //attachSocketIO(io,socket);
  //socket.emit('connectionTest', { message: 'Connection successful!' });
 
  function handleLapCompleted(data) {
    console.log("lapCompleted event received!", data);
    lapCompleted(io, data.raceId, data.driver, data.car, data.lapTime);
}
  socket.emit("lapCompleted", { status: "received" });
  socket.off("lapCompleted", handleLapCompleted);
  socket.on("lapCompleted", handleLapCompleted); 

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
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  });
  
  //listen to request on race mode changing 
  socket.on('changeRaceMode', (mode) => {
  //const result = updateRaceMode(mode);  Call switch mode func
  console.log(`Changing mode to: ${mode}`);
        io.emit("raceModeUpdate", { mode });
   /*  if (result.error) {
      socket.emit('error', { message: result.error }); //return error to client
    } */    
   });

  // socket.on('startTimer', (duration) => {
  //   console.log(`Starting timer for ${duration} seconds`);
  //   io.emit('timerUpdate', { remainingTime: duration });
  // }); 
  socket.on('stop-timer', (socket) => {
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
    const nextRace = getNextRace();
    io.emit("nextRaceActivated", nextRace);
  });

  socket.on('finishRace', () => {
    console.log("Race finished!");
    io.emit("raceCompleted", { message: "Race is finished!" });
  });

   socket.on('lapCompleted', (data) => {
    const { raceId, driver, car, lapTime } = data;
    lapCompleted(io, raceId, driver, car, lapTime);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});
  
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
//console.log(`Server running at http://localhost:${PORT}`); //commented out to avoid console clutter
});
