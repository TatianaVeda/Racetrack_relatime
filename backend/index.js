
//racetrack/backend/index.js

const express = require('express');
const http = require('http'); 
const { initSocket } = require('./src/sockets/socketServer');

const app = express(); 
const server = http.createServer(app);

const io = initSocket(server); 

require('dotenv').config();
const path = require('path');
const cors = require('cors');
<<<<<<< HEAD
=======

const app = express(); 
const server = http.createServer(app);
const devMode = process.env.DEV_MODE === 'true';
// Middleware  CORS options
const corsOptions = {
  cors: {
  origin: devMode ? '*' : 'http://localhost:3000', // allow only the frontend to connect
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'], // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key'], // allowed HTTP headers
  credentials: true,
    },
 };
// Create WebSocket-server
const io = new Server(server, corsOptions);
>>>>>>> main

const devMode = process.env.DEV_MODE === 'true';
console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

<<<<<<< HEAD
const { accessControl } = require('./src/middleware/accessControl');
const { lapCompleted } = require('./src/sockets/raceControl');
const { loadRaceSessions, raceSessions } = require('./src/models/raceSessions');
const { getLeaderboard } = require("./src/models/leaderboard");

const corsOptions = {
  origin: ["http://localhost:3000", "*"], // allow all
  methods: ['GET,HEAD,PUT,PATCH,POST,DELETE'], // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'], // allowed HTTP headers
  credentials: true,
};

app.use(cors(corsOptions)); // apply CORS middleware
=======
//app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(cors(corsOptions)); // apply from const io = new Server(server, { cors: {...
>>>>>>> main
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

// Routes and imports
const { accessControl } = require('./src/middleware/accessControl');
const { lapCompleted } = require('./src/sockets/raceControl');
const { attachSocketIO: attachSocketIORaceSessions } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk');
const { createRaceControlRouter, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
//const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const { updateRaceMode } = require('./src/models/raceSessions');

const leaderboardRoutes = require('./src/routes/leaderboard');
const { attachSocketIO: attachLeaderboardSocket } = require('./src/models/leaderboard');
const lapLineTrackerRoutes = require('./src/routes/lapLineTracker');
<<<<<<< HEAD
const { attachSocketIO: attachLapLineTrackerSocket } = require('./src/models/lapLineTracker');

=======
const { attachSocketIO: attachSocketIOLapLineTracker } = require('./src/models/lapLineTracker');
const { getNextRace } = require('./src/models/raceSessions'); 

// Attach Socket.IO
>>>>>>> main
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachLeaderboardSocket(io);
attachLapLineTrackerSocket(io);

<<<<<<< HEAD
console.log('Loading race sessions on startup...');
loadRaceSessions();

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
=======
const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';// access control middleware
>>>>>>> main
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);

/* app.use(express.json()); //always before route handlers
accessControl(app, {
  '/front-desk': { key: process.env.FRONT_DESK_KEY, routes: frontDeskRoutes },
  '/race-control': { key: process.env.RACE_CONTROL_KEY, routes: raceControlRoutes },
}); 
// Apply access control
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
*/
/* const routeConfigs = {
  '/front-desk': {
    key: frontDeskKey,
    routes: frontDeskRoutes,
  },
  '/race-control': {
    key: raceControlKey,
    routes: raceControlRoutes,
  },
  '/lap-line-tracker': {
    key: lapLineTrackerKey, 
    routes: lapLineTrackerRoutes, 
  },
};

accessControl(app, routeConfigs); */
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/race-flag', updateRaceMode);

app.use(express.static(path.join(__dirname, '../frontend/public')));

<<<<<<< HEAD
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  function handleLapCompleted(data) {
    console.log("lapCompleted event received!", data);
    lapCompleted(io, data.raceId, data.driver, data.car, data.lapTime);
}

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

  socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
=======
io.on('connection', (socket) => { // test real-time communication
  console.log('Client connected:', socket.id);
  //attachSocketIO(io,socket);
  attachSocketIORaceControl(io, socket);
  /*  attachSocketIORaceSessions(io, socket);
  attachSocketIOLeaderboard(io, socket);
  attachSocketIOLapLineTracker(io, socket); */
  //socket.emit('connectionTest', { message: 'Connection successful!' });
 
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

   socket.on('lapCompleted', (data) => {
    const { raceId, driver, car, lapTime } = data;
    lapCompleted(io, raceId, driver, car, lapTime);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
>>>>>>> main
  });
});
  
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
<<<<<<< HEAD
  //console.log(`Server running at http://localhost:${PORT}`);
});
=======
//console.log(`Server running at http://localhost:${PORT}`); //commented out to avoid console clutter
});
>>>>>>> main
