//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');

const frontDeskRoutes = require('./routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO } = require('./routes/raceControl'); 

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); // Initialize Socket.IO

attachSocketIO(io); 

app.use(express.static(path.join(__dirname, '../frontend/public')));
// or below
//app.use(express.static('public')); // middleware serving static files for frontend

// Serve the HTML files for each interface
app.get('/front-desk', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/front-desk.html')); // Ensure correct path
});

app.get('/race-control', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/race-control.html')); // Ensure correct path
});

app.get('/lap-line-tracker', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/lap-line-tracker.html')); // Ensure correct path
});

app.get('/leader-board', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/leader-board.html')); // Ensure correct path
});

app.get('/next-race', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/next-race.html')); // Ensure correct path
});

app.get('/race-countdown', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/race-countdown.html')); // Ensure correct path
});

app.get('/race-flag', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/race-flag.html')); // Ensure correct path
});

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
