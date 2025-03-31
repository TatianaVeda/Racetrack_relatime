//racetrack/backend/src/index.js  
// ESM modules
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';

// Set up __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Determine the correct path to .env file
const envPath = path.resolve(__dirname, '../.env');
console.log("Current working directory:", process.cwd());
console.log("Resolved .env path:", envPath);

// Check if .env file exists
if (fs.existsSync(envPath)) {
  console.log(".env file exists at the resolved path");
  // Load environment variables
  dotenv.config({ path: envPath });
} else {
  console.error("ERROR: .env file not found at:", envPath);
  console.error("Please make sure the .env file exists in the backend directory");
}

import { createServer } from 'http';
import { initSocket } from './sockets/socketServer.js';
import { lapCompleted } from './sockets/raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from './utils/timer.js';
import cors from 'cors';

import {
  getAllRaceSessions,
  assignCarsToDrivers,
  deleteRaceSession,
  addRaceSession,
  editRaceSession,
  loadRaceSessions,
  setCurrentRace,
  getCurrentRace,
  updateRaceMode,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
} from './models/raceSessions.js';

const app = express();
const server = createServer(app);
const io = initSocket(server);

//Create WebSocket-server
const corsOptions = {
  cors: {
    origin: ["http://localhost:3000", "*"],
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
    credentials: true,
  },
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log("WebSocket initialized:", io ? "Ready" : "Not initialized");

import { accessControl } from './middleware/accessControl.js';
import { lapLineTrackerRoutes } from './routes/lapLineTracker.js';

const devMode = process.env.DEV_MODE === 'true'; 

const FRONT_DESK_KEY = process.env.FRONT_DESK_KEY;
const RACE_CONTROL_KEY = process.env.RACE_CONTROL_KEY;
const LAP_LINE_TRACKER_KEY = process.env.LAP_LINE_TRACKER_KEY;

if (!FRONT_DESK_KEY || !RACE_CONTROL_KEY || !LAP_LINE_TRACKER_KEY) {
  console.error("\n========== ERROR: MISSING ENVIRONMENT VARIABLES ==========");
  console.error("The following environment variables must be set:");
  
  if (!FRONT_DESK_KEY) console.error("- FRONT_DESK_KEY");
  if (!RACE_CONTROL_KEY) console.error("- RACE_CONTROL_KEY");
  if (!LAP_LINE_TRACKER_KEY) console.error("- LAP_LINE_TRACKER_KEY");
  
  console.error("\nPlease set these in your .env file or environment variables.");
  console.error("Example .env file:");
  console.error("FRONT_DESK_KEY=your_front_desk_key_here");
  console.error("RACE_CONTROL_KEY=your_race_control_key_here");
  console.error("LAP_LINE_TRACKER_KEY=your_lap_line_tracker_key_here");
  console.error("DEV_MODE=true");
  console.error("PORT=8080");
  console.error("\nExiting process...");
  console.error("===========================================================\n");
  
  process.exit(1);
}
console.log("Access keys configured successfully");
console.log('Backend DEV_MODE:', devMode);

const isProduction = process.env.NODE_ENV === "production"; 
const frontendPath = isProduction
     ? path.resolve(__dirname, '../../frontend/public')
     : path.resolve(__dirname, '../../frontend/build');
app.use(express.static(frontendPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) {
      console.error("Failed to load index.html:", err);
      res.status(500).send("Frontend build not found.");
    }
  });
}); 

app.use('/race/front-desk', accessControl(FRONT_DESK_KEY));
app.use('/race/race-control', accessControl(RACE_CONTROL_KEY));
app.use('/race/lap-line-tracker', accessControl(LAP_LINE_TRACKER_KEY), lapLineTrackerRoutes);
app.use('/next-race', getNextRace);
app.use('/race-flag', updateRaceMode);

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Running in ${devMode ? 'DEVELOPMENT' : 'PRODUCTION'} mode`);
  console.log('Available endpoints:');
  console.log('- Employee (protected): /race/front-desk, /race/race-control, /race/lap-line-tracker');
  console.log('- Public: /next-race, /race-flag');
});

// send messages, events by Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
 
  socket.on('assignCars', ({ raceId, assignments }) => {
    assignments = assignments.map(({ carNumber, driver }) => ({ carNumber, driver }));
    const updated = assignCarsToDrivers(raceId, assignments);
    if (updated.error) {
      socket.emit('errorMsg', updated.error);
    }
  });

  socket.on("startRace", () => {
    console.log("Received startRace event");
    io.emit("raceStarted", { message: "Race has started!" });
  });

  socket.on("changeRaceMode", (mode) => {
    console.log(`Changing RaceMode from client, to: ${mode}`);
    io.emit("raceModeUpdate", { mode });
  });
       
  socket.emit("lapCompleted", { status: "received" });
     
  socket.on('lap-completed', () => {
    stopLapTimer(io);
    startLapTimer(io);
  });
    
  socket.on('lapCompleted', (data) => {
    const { raceId, car, driver, lapTime } = data;
    lapCompleted(io, raceId, car, driver, lapTime);
  });

  socket.on("raceEndedMessage", (data) => {
    console.log("Race Ended Event:", data);
    socket.emit("raceEndedMessage", data);
  });

  socket.on('stop-timer', () => {
    console.log("Received stop-timer event");
    stopRaceTimer(io);
    stopLapTimer(io);
  });

  socket.on('start-timer', (raceDuration) => {
    startRaceTimer(io, raceDuration)
  });

  socket.on('start-lap-timer', () => {
    console.log('Lap timer started');
    startLapTimer(io);
  });

  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const nextRace = transitionToNextRace();
    if (nextRace.error) {
      // socket.emit('errorMsg', next.error);
    } else {
      io.emit('nextRaceActivated', nextRace);
    }    
  });
  
  socket.on('finishRace', () => {
    console.log("Race finished!");
    
    // Check if the race is already marked as finished
    const currentRace = getCurrentRace();
    if (currentRace && currentRace.status === 'completed') {
      console.log("Race already completed, ignoring duplicate event");
      return;
    }
    
    // Mark the race as completed
    const result = markRaceAsCompleted();
    
    if (result && !result.error) {
      io.emit("raceCompleted", { status: "completed", id: result.id });
    } else if (result && result.error) {
      socket.emit("errorMsg", result.error);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

