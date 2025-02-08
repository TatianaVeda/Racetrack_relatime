//racetrack/backend/index.js

const express = require('express');
const http = require('http'); 
const { initSocket } = require('./src/sockets/socketServer');

const app = express(); 
const server = http.createServer(app);

const io = require('socket.io')(server, {
  pingInterval: 25000, //send pings every 25 seconds
  pingTimeout: 60000,  //disconnect client if no response in 60s
}); 

require('dotenv').config();
const path = require('path');
const cors = require('cors');

const devMode = process.env.DEV_MODE === 'true';
console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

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
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

const { attachSocketIO: attachSocketIORaceSessions } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk');
const { createRaceControlRouter, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const { updateRaceMode } = require('./src/models/raceSessions');
const leaderboardRoutes = require('./src/routes/leaderboard');
const { attachSocketIO: attachLeaderboardSocket } = require('./src/models/leaderboard');
const lapLineTrackerRoutes = require('./src/routes/lapLineTracker');
const { attachSocketIO: attachLapLineTrackerSocket } = require('./src/models/lapLineTracker');
const { getNextRace } = require('./src/models/raceSessions'); 

attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachLeaderboardSocket(io);
attachLapLineTrackerSocket(io);

console.log('Loading race sessions on startup...');
loadRaceSessions();

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);

app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race-flag', updateRaceMode);

app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));

app.use(express.static(path.join(__dirname, '../frontend/public')));

const connectedClients = new Map(); //track connected clients

const MAX_CLIENTS = 5; 

io.on("connection", (socket) => {
  if (connectedClients.size >= MAX_CLIENTS) {
    console.log("Max client limit reached. Disconnecting:", socket.id);
    socket.disconnect(true);
    return;
  }

  const clientIp = socket.handshake.address;

  if (connectedClients.has(clientIp)) {
    console.log(`Duplicate connection from ${clientIp}. Keeping latest connection.`);
    connectedClients.get(clientIp).disconnect(true); // Force close old socket
  }

  connectedClients.set(clientIp, socket);

  socket.on("startRace", () => {
    console.log("Received startRace event");
    io.emit("raceStarted", { message: "Race has started!" });
  });

  socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  });

  socket.on('changeRaceMode', (mode) => { //listen to request on race mode changing 
    console.log(`Changing mode to: ${mode}`);
      io.emit("raceModeUpdate", { mode });
      console.log('Emitting raceModeUpdate with mode:', mode);   
  });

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

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
    if (connectedClients.get(clientIp) === socket) {
      connectedClients.delete(clientIp); //remove from tracking
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  //console.log(`Server running at http://localhost:${PORT}`); //commented out to avoid console clutter
});