import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { accessControl } from './middleware/accessControl.js';
import { setupSocketServer } from './sockets/socketServer.js';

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

// Set up Socket.IO server
setupSocketServer(io, RACE_DURATION);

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