//\racetrack\backend\index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const cors = require('cors');

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); 

const devMode = process.env.DEV_MODE === 'true';

console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
// Middleware
const corsOptions = {
  origin: 'http://localhost:3000', // allow only the frontend to connect
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key'], // allowed HTTP headers
  credentials: true,
};

app.use(cors(corsOptions)); // apply CORS middleware
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

// Routes and imports
const { accessControl } = require('./src/middleware/accessControl');
const { attachSocketIO: attachSocketIORaceSessions } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
//const { raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const { updateRaceMode } = require('./src/models/raceSessions');
const leaderboardRoutes = require('./src/routes/leaderboard');
const { attachSocketIO: attachSocketIOLeaderboard } = require('./src/models/leaderboard');
const lapLineTrackerRoutes = require('./src/routes/lapLineTracker');
const { getNextRace } = require('./src/models/raceSessions'); 

// Attach Socket.IO
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOLeaderboard(io);

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';// access control middleware
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';

//const raceControlRoutes = createRaceControlRouter(devMode);

/* app.use(express.json()); //always before route handlers
accessControl(app, {
  '/front-desk': { key: process.env.FRONT_DESK_KEY, routes: frontDeskRoutes },
  '/race-control': { key: process.env.RACE_CONTROL_KEY, routes: raceControlRoutes },
}); 
// Apply access control
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
*/
const routeConfigs = {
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

accessControl(app, routeConfigs);

app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
//app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
//app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/race-flag', updateRaceMode);

app.use(express.static(path.join(__dirname, '../frontend/public'))); // serve static files

io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  attachSocketIO(io,socket);
  attachSocketIORaceControl(io, socket);
  socket.emit('connectionTest', { message: 'Connection successful!' });

  // listen to request on race mode changing 
  socket.on('changeRaceMode', (mode) => {
    const result = updateRaceMode(mode); // Call switch mode func
    if (result.error) {
      socket.emit('error', { message: result.error }); //return error to client
    }
  });
  socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
