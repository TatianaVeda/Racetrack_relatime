//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');

const { attachSocketIO } = require("./models/raceSessions");
const frontDeskRoutes = require('./backend/routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./backend/routes/raceControl');

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); 

attachSocketIO(io);
attachSocketIORaceControl(io);

app.use(express.json());

app.use('/front-desk', frontDeskRoutes);
app.use('/race-control', raceControlRoutes);

// defining routes as placeholders for interfaces
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));

app.use(express.static(path.join(__dirname, '../frontend/public')));

io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  socket.emit('connectionTest', { message: 'Connection successful!' });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  const host = 'http://localhost';
  console.log(`Server running at ${host}:${PORT}`);
});
