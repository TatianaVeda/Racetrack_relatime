//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const cors = require('cors');

const { accessControl } = require('./src/middleware/accessControl');
const { attachSocketIO } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const raceCountdownRoutes = require('./src/routes/raceCountdown');

const app = express(); 
const server = http.createServer(app);

app.use(cors({
  origin: 'http://localhost:5000',
  credentials: true,
}));

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5000',
    credentials: true,
  },
}); 

app.use(express.json()); //always before route handlers
app.use('/', raceCountdownRoutes);

accessControl(app, {
  '/front-desk': { key: process.env.FRONT_DESK_KEY, routes: frontDeskRoutes },
  '/race-control': { key: process.env.RACE_CONTROL_KEY, routes: raceControlRoutes },
});

app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));

app.use(express.static(path.join(__dirname, '../frontend/public'))); // serve static files

io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  attachSocketIO(io,socket);
  attachSocketIORaceControl(io, socket);
  socket.emit('connectionTest', { message: 'Connection successful!' });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  const host = 'http://localhost';
  console.log(`Server running at ${host}:${PORT}`);
});
