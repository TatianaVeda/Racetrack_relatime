//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');

const { attachSocketIO } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); 

app.use(express.json()); //always before route handlers

const accessControl = require('./src/middleware/accessControl');

const frontDeskKey = process.env.FRONT_DESK_KEY; // protect frontDesk with a key
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);

const raceControlKey = process.env.RACE_CONTROL_KEY;
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);

attachSocketIO(io);
attachSocketIORaceControl(io);

app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));

app.use(express.static(path.join(__dirname, '../frontend/public'))); // serve static files

io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  socket.emit('connectionTest', { message: 'Connection successful!' });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
//console.log("process port", process.env.PORT);
server.listen(PORT, () => {
  const host = 'http://localhost';
  console.log(`Server running at ${host}:${PORT}`);
});
