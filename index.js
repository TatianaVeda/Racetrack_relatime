//index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { attachSocketIO } = require("./models/raceSessions");
const frontDeskRoutes = require('./backend/routes/frontDesk'); // import route modules

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); 


attachSocketIO(io); 

app.use(express.json());

app.use('/front-desk', frontDeskRoutes);

// defining routes as placeholders for interfaces
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/race-control', (req, res) => res.send('Race Control Interface'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));

app.use(express.static('public'));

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
