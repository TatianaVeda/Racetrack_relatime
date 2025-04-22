import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { accessControl } from './middleware/accessControl.js';
import { setupSocketServer } from './sockets/socketServer.js';
import fs from 'fs/promises';

// Get directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Check required environment variables
const requiredEnvVars = ['RECEPTIONIST_KEY', 'OBSERVER_KEY', 'SAFETY_KEY'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} environment variable is required.`);
    console.error('Please set all required access keys in the .env file or as environment variables.');
    console.error(`Required keys: ${requiredEnvVars.join(', ')}`);
    process.exit(1);
  }
}

// Configuration
const PORT = process.env.PORT || 3001;
const isDev = process.env.NODE_ENV === 'development';
const RACE_DURATION = isDev ? 60 : 600; // 1 minute in dev mode, 10 minutes in production

console.log(`Starting server in ${isDev ? 'development' : 'production'} mode`);
console.log(`Race duration: ${RACE_DURATION} seconds`);

// Create Express app
const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
app.use(express.json());

// Apply middleware
app.use(accessControl);

// Serve static files from the React build directory
app.use(express.static(path.join(__dirname, '../../frontend/dist')));

// Handle client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/dist', 'index.html'));
});

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true
  },
  path: '/socket.io'
});

let serverModels = {};

// Set up Socket.IO server
setupSocketServer(io, RACE_DURATION).then(models => {
  serverModels = models; 
  console.log('Socket server initialized with models');
  restoreTimerState(); // Restore timer
});

// Start server
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Access the interfaces at:`);
  console.log(`- Front Desk: http://localhost:${PORT}/front-desk`);
  console.log(`- Race Control: http://localhost:${PORT}/race-control`);
  console.log(`- Lap-line Tracker: http://localhost:${PORT}/lap-line-tracker`);
  console.log(`- Leader Board: http://localhost:${PORT}/leader-board`);
  console.log(`- Next Race: http://localhost:${PORT}/next-race`);
  console.log(`- Race Countdown: http://localhost:${PORT}/race-countdown`);
  console.log(`- Race Flags: http://localhost:${PORT}/race-flags`);
  console.log('\nFor mobile access:');
  console.log('1. Start ngrok: ngrok http 3001');
  console.log('2. Use the ngrok URL provided in the terminal');
});

// 
process.on('SIGINT', handleShutdown);
process.on('SIGTERM', handleShutdown);

// Restore timer state from file
async function restoreTimerState() {
  const timerStatePath = path.join(__dirname, '../data/timerState.json');
  
  try {
    // Check if timer state file exists
    const exists = await fs.access(timerStatePath).then(() => true).catch(() => false);
    if (!exists) {
      console.log('No timer state file found, skipping timer restoration');
      return;
    }
    
    console.log(`Restoring timer state from ${timerStatePath}`);
    const data = await fs.readFile(timerStatePath, 'utf8');
    const savedState = JSON.parse(data);
    
    // Load race control state first to get current race status
    await serverModels.raceControl.loadState();
    console.log(`Race control status: ${JSON.stringify(serverModels.raceControl.getRaceStatus())}`);
    
    // Extract race status information
    const raceControlStatus = serverModels.raceControl.getRaceStatus();
    const isFinishMode = raceControlStatus.mode === 'Finish';
    const isRaceInProgress = raceControlStatus.inProgress;
    
    // Load lap line tracker state
    await serverModels.lapLineTracker.loadState();
    
    // Calculate time to restore
    let timeToRestore = 0;
    let shouldResumeTimer = false;
    
    // First, log shutdown information for debugging
    const shutdownTime = savedState.exactStopTime || savedState.timestamp;
    const currentTime = Date.now();
    const elapsedSinceShutdown = Math.floor((currentTime - shutdownTime) / 1000);
    console.log(`Server was down for approximately ${elapsedSinceShutdown} seconds`);
    console.log(`Saved state: isRunning=${savedState.isRunning}, remainingSeconds=${savedState.remainingSeconds}, percentRemaining=${savedState.percentRemaining?.toFixed(2)}%`);
    
    // If there was remaining time and timer was running
    if (savedState.isRunning && 
        ((savedState.remainingSeconds && savedState.remainingSeconds > 0) || 
         (savedState.percentRemaining && savedState.percentRemaining > 0))) {
      
      // If in Finish mode, don't resume the timer
      if (isFinishMode) {
        console.log('Race is in Finish mode, not resuming timer');
        timeToRestore = savedState.remainingSeconds || 0;
        shouldResumeTimer = false;
      } else if (isRaceInProgress) {
        // Calculate time to restore based on percentage if available
        if (savedState.percentRemaining !== undefined && savedState.totalDuration) {
          // Use percentage-based calculation for more accuracy
          timeToRestore = Math.round((savedState.percentRemaining / 100) * savedState.totalDuration);
          console.log(`Using percentage (${savedState.percentRemaining.toFixed(2)}%) to restore timer: ${timeToRestore}s`);
        } else {
          // Fall back to old method for backward compatibility
          timeToRestore = Math.max(0, savedState.remainingSeconds - elapsedSinceShutdown);
          console.log(`Using elapsed time calculation to restore timer: ${timeToRestore}s`);
        }
        
        shouldResumeTimer = timeToRestore > 0;
        console.log(`Restoring timer with ${timeToRestore} seconds remaining`);
        console.log(`Timer will ${shouldResumeTimer ? 'resume' : 'not resume'}`);
      } else {
        // Race is not in progress but timer had time
        timeToRestore = savedState.remainingSeconds || 0;
        shouldResumeTimer = false;
        console.log('Race is not in progress, not resuming timer');
      }
    } else {
      // Timer was not running or had no time remaining
      timeToRestore = savedState.remainingSeconds || 0;
      shouldResumeTimer = false;
      console.log(`Timer was ${savedState.isRunning ? 'active' : 'inactive'} with ${timeToRestore} seconds remaining`);
    }
    
    // Set timer remaining time
    if (serverModels.timer) {
      serverModels.timer.setRemaining(timeToRestore);
      console.log(`Timer value set to ${timeToRestore} seconds`);
    }
    
    // Make sure RaceControl and LapLineTracker are in sync
    serverModels.raceControl.raceStatus.remainingTime = timeToRestore;
    
    // Set LapLineTracker.raceInProgress based on RaceControl status
    if (isRaceInProgress && !isFinishMode) {
      serverModels.lapLineTracker.raceInProgress = true;
      console.log('Setting LapLineTracker raceInProgress = true because race is in progress and not in Finish mode');
    } else {
      serverModels.lapLineTracker.raceInProgress = false;
      console.log(`Setting LapLineTracker raceInProgress = false (race in progress: ${isRaceInProgress}, finish mode: ${isFinishMode})`);
    }
    
    // Save updated states
    await serverModels.raceControl.saveState();
    await serverModels.lapLineTracker.saveState();
    
    // Emit events to notify clients about race status
    io.emit('race:status', raceControlStatus);
    io.emit('leaderboard:update', serverModels.lapLineTracker.getLeaderboard());
    
    // Emit events to notify clients about timer (initially paused)
    io.emit('timer:update', {
      remaining: timeToRestore,
      isActive: false // Initially set to paused while waiting for clients to connect
    });
    
    // Resume timer if it should be running, but add a delay to allow clients to connect
    if (shouldResumeTimer) {
      // Wait for a short period to allow clients to connect before starting the timer
      // In development mode, use a longer delay for testing
      const connectionDelay = isDev ? 5000 : 3000; // 5 seconds in dev, 3 seconds in production
      console.log(`Adding ${connectionDelay/1000} second delay before resuming timer to allow clients to connect...`);
      
      // Create a promise that resolves after the delay
      await new Promise(resolve => setTimeout(resolve, connectionDelay));
      
      console.log('Resuming timer after connection delay');
      if (serverModels.timer) {
        serverModels.timer.resume();
        io.emit('timer:update', {
          remaining: serverModels.timer.getRemaining(),
          isActive: serverModels.timer.isActive()
        });
      }
    }
    
    console.log('Timer state restoration completed');
  } catch (error) {
    console.error('Error restoring timer state:', error);
  }
}

// Add function to handle shutdown:
async function handleShutdown() {
  console.log('\nShutting down server...');
  
  try {
    // Save timer state first if it's active
    if (serverModels.timer) {
      // Get current time for maximum accuracy
      const now = Date.now();
      
      // Get current race control status
      const raceStatus = serverModels.raceControl?.getRaceStatus();
      
      // Calculate percentage of time remaining
      const remainingSeconds = serverModels.timer.getRemaining();
      const totalDuration = RACE_DURATION; // Total race duration from configuration
      const percentRemaining = (remainingSeconds / totalDuration) * 100;
      
      // Save timer state with percentage
      const timerState = {
        remainingSeconds: remainingSeconds,          // Keep absolute value for reference
        percentRemaining: percentRemaining,          // Store as percentage of total time
        isRunning: serverModels.timer.isActive(),
        timestamp: now,
        exactStopTime: now,                          // Save exact moment of shutdown
        totalDuration: totalDuration,                // Save total duration for reference
        raceMode: raceStatus?.mode || 'Unknown',     // Include race mode for reference
        raceInProgress: raceStatus?.inProgress || false // Include race in progress flag
      };
      
      await fs.writeFile(
        path.join(__dirname, '../data/timerState.json'), 
        JSON.stringify(timerState, null, 2)
      );
      console.log(`Timer state saved, remaining: ${remainingSeconds}s (${percentRemaining.toFixed(2)}%)`);
      
      // Ensure race control has the same remaining time value
      if (serverModels.raceControl) {
        serverModels.raceControl.raceStatus.remainingTime = remainingSeconds;
        // Make sure to save race control after updating the remaining time
        await serverModels.raceControl.saveState();
        console.log('Race control synchronized with timer before saving');
      }
    }
    
    // Save all other model states
    if (serverModels.raceSessions) {
      await serverModels.raceSessions.saveState();
      console.log('Race sessions saved successfully');
    }
    
    if (serverModels.lapLineTracker) {
      // Make sure LapLineTracker race state is in sync with RaceControl
      if (serverModels.raceControl) {
        const raceStatus = serverModels.raceControl.getRaceStatus();
        serverModels.lapLineTracker.raceInProgress = raceStatus.inProgress && raceStatus.mode !== 'Finish';
        console.log(`Syncing LapLineTracker.raceInProgress to ${serverModels.lapLineTracker.raceInProgress} before saving`);
      }
      await serverModels.lapLineTracker.saveState();
      console.log('Lap tracker data saved successfully');
    }
    
    if (serverModels.leaderboard) {
      await serverModels.leaderboard.saveState();
      console.log('Leaderboard saved successfully');
    }
    
    if (serverModels.raceControl && !serverModels.timer?.isActive()) {
      // Save race control state (only if not already saved above)
      await serverModels.raceControl.saveState();
      console.log('Race control state saved successfully');
    }
    
    console.log('All data saved. Server shutdown complete.');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
} 