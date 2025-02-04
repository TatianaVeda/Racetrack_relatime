//racetrack/backend/index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const cors = require('cors');
const devMode = process.env.DEV_MODE === 'true';

console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

const app = express();

const { accessControl } = require('./src/middleware/accessControl');
const { lapCompleted } = require('./src/sockets/raceControl');

const corsOptions = {
  origin: devMode ? '*' : 'http://localhost:3000', // allow all origins in dev mode
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'], // allowed HTTP headers
  credentials: true,
};


app.use(cors(corsOptions)); // apply CORS middleware
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

const { attachSocketIO: attachSocketIORaceSessions } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
const { createRaceControlRouter, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const leaderboardRoutes = require('./src/routes/leaderboard');
const { attachSocketIO: attachSocketIOLeaderboard } = require('./src/models/leaderboard');
const lapLineTrackerRoutes = require('./src/routes/lapLineTracker');
const { attachSocketIO: attachSocketIOLapLineTracker } = require('./src/models/lapLineTracker');
const { attachSocketIO: attachSocketIOTimer, startTimer, stopTimer, getTimer } = require('./src/utils/timer');

const server = http.createServer(app);
const io = new Server(server); 

attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOLeaderboard(io);
attachSocketIOLapLineTracker(io);

attachSocketIOTimer(io);

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);

app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/leaderboard', leaderboardRoutes);

app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));

app.use(express.static(path.join(__dirname, '../frontend/public'))); // serve static files

io.on('connection', (socket) => {
  console.log('A client connected:', socket.id);

  socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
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
