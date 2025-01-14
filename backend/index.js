//\racetrack\backend\index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const cors = require('cors');

console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
// Initialize Express app first
const app = express();

const corsOptions = {
  origin: 'http://localhost:3000', // Allow frontend origin
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // Allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key'], // Allowed headers
  credentials: true,
};

app.use(cors(corsOptions)); // Apply CORS middleware

const { attachSocketIO } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');

const server = http.createServer(app);
const io = new Server(server); 

app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

const accessControl = require('./src/middleware/accessControl');

// Apply access control middleware
const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);

const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);

// Attach Socket.IO
attachSocketIO(io);
attachSocketIORaceControl(io);

// Basic routes
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.get('/lap-line-tracker', (req, res) => res.send('Lap Line Tracker Interface'));

// Serve static files
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Socket.IO events
io.on('connection', (socket) => {
  console.log('A client connected:', socket.id);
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
