//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const frontDeskRoutes = require('./routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO } = require('./routes/raceControl'); 

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); // Initialize Socket.IO


attachSocketIO(io); 

app.use(express.static('../frontend/public')); // serve static files

// defining routes as placeholders for interfaces
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/front-desk', frontDeskRoutes);
app.use('/race-control', raceControlRoutes);
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));


io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  //socket.emit('connectionTest', { message: 'Connection successful!' });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  const host = 'http://localhost';
  console.log(`Server running at ${host}:${PORT}`);
});
