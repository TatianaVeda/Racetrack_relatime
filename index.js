import express from 'express';
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express(); 
const server = http.createServer(app);
const io = new Server(server); // Initialize Socket.IO

app.use(express.static('public')); // middleware serving static files for frontend

// defining routes as placeholders for interfaces
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/front-desk', (req, res) => res.send('Front Desk Interface'));
app.get('/race-control', (req, res) => res.send('Race Control Interface'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));


io.on('connection', (socket) => { // test real-time communication
  console.log('A client connected:', socket.id);
  socket.emit('connectionTest', { message: 'Connection successful!' });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
