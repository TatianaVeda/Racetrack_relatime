//racetrack/backend/src/index.js

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const devMode = process.env.DEV_MODE === 'true';
console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

import { accessControl } from './middleware/accessControl.js';
import { lapCompleted }  from './sockets/raceControl.js';
import { loadRaceSessions, raceSessions }  from './models/raceSessions.js';
import { getLeaderboard }  from './models/leaderboard.js';

// const corsOptions = {
//   origin: ["http://localhost:3000", "*"], // allow all
//   methods: ['GET,HEAD,PUT,PATCH,POST,DELETE'], // allowed HTTP methods
//   allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'], // allowed HTTP headers
//   credentials: true,
// };

app.use(cors());
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

import { attachSocketIO as attachSocketIORaceSessions } from './models/raceSessions.js';
import { frontDeskRoutes } from './routes/frontDesk.js'; // import route modules
import { createRaceControlRouter, attachSocketIO as attachSocketIORaceControl } from './routes/raceControl.js';
//import { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } from './src/routes/raceControl.js';
import { updateRaceMode } from './models/raceSessions.js';

import { leaderboardRoutes } from './routes/leaderboard.js';
import { attachSocketIO as attachSocketIOLeaderboard } from './models/leaderboard.js';
import { lapLineTrackerRoutes } from './routes/lapLineTracker.js';
import { attachSocketIO as attachSocketIOLapLineTracker } from './models/lapLineTracker.js';
import { getNextRace } from './models/raceSessions.js'; 

// Attach Socket.IO
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOLeaderboard(io);
attachSocketIOLapLineTracker(io);

console.log('Loading race sessions on startup...');
loadRaceSessions();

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

if (process.env.NODE_ENV === "production") {
  const frontendPath = path.join(__dirname, "../../frontend/build");
  app.use(express.static(frontendPath));
  app.get("*", (req, res) => {
    res.sendFile(path.resolve(frontendPath, "index.html"));
  });
}

io.on('connection', (socket) => { // test real-time communication
  console.log('Client connected:', socket.id);
  //attachSocketIO(io,socket);
  //socket.emit('connectionTest', { message: 'Connection successful!' });
 
  function handleLapCompleted(data) {
    console.log("lapCompleted event received!", data);
    lapCompleted(io, data.raceId, data.driver, data.car, data.lapTime);
}
  socket.emit("lapCompletedAck", { status: "received" });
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

  socket.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    io.emit('timerUpdate', { remainingTime: duration });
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
console.log(`Server running at http://localhost:${PORT}`);
});
