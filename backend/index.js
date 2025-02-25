//racetrack/backend/index.js  

// ESM modules

import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import socket from '../config/socket';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const devMode = process.env.DEV_MODE === 'true';
const corsOptions = {
  cors: {
    origin: devMode ? '*' : 'http://localhost:3000',
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-access-key'],
    credentials: true,
  },
};
const io = new Server(server, corsOptions);//Socket.IO
// races model 
let races = []; // for example [{ id: 1, cars: [{ number: 1, driver: 'John' }], status: 'pending' }, ...]

console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Импорты маршрутов и модулей (убедитесь, что пути и расширения файлов соответствуют вашей структуре)
import { accessControl } from './src/middleware/accessControl.js';
import { lapCompleted } from './src/sockets/raceControl.js';
import { attachSocketIO as attachSocketIORaceSessions, updateRaceMode, assignCarsToDrivers, getNextRace, getAllRaceSessions } from './src/models/raceSessions.js';
import frontDeskRoutes from './src/routes/frontDesk.js';
import { createRaceControlRouter, attachSocketIO as attachSocketIORaceControl } from './src/routes/raceControl.js';
import leaderboardRoutes from './src/routes/leaderboard.js';
import { attachSocketIO as attachSocketIOLeaderboard } from './src/models/leaderboard.js';
import lapLineTrackerRoutes from './src/routes/lapLineTracker.js';
import { attachSocketIO as attachSocketIOLapLineTracker } from './src/models/lapLineTracker.js';

// Подключаем обработчики сокетов из моделей

//attachSocketIOLeaderboard(io);
//attachSocketIOLapLineTracker(io);

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);

// Роуты API
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/front-desk',  accessControl(frontDeskKey), frontDeskRoutes);
app.use('/leaderboard', leaderboardRoutes);

// 
app.get('/next-race', (req, res) => {
  const nextRaceData = getNextRace();
  if (!nextRaceData) {
    return res.status(404).json({ error: 'No upcoming races.' });
  }
  if (nextRaceData.error) {
    return res.status(400).json({ error: nextRaceData.error });
  }
  res.json({ message: 'Next race processed.', nextRace: nextRaceData });
});
// Этот маршрут обрабатывает POST‑запрос на обновление флага гонки
app.post('/race-flag', (req, res) => {
  const { mode } = req.body; // ожидаем, что клиент пришлёт новый режим в теле запроса
  if (!mode) {
    return res.status(400).json({ error: 'Race mode is required.' });
  }

  const result = updateRaceMode(mode); // вызываем функцию обновления режима
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  // Если нужно, можно отправить через Socket.IO уведомление:
  io.emit('raceModeUpdate', { mode });

  res.json({ message: `Race flag updated to ${mode}.`, currentRace: result });
});

app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);

app.use(express.static(path.join(__dirname, '../frontend/public')));


attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);


// Если updateRaceMode используется как функция для обновления режима, а не как middleware,
// можно создать отдельный маршрут (например, POST /race-flag), если это необходимо.
// Например:
// app.post('/race-flag', (req, res) => {
//   const { mode } = req.body;
//   const result = updateRaceMode(mode);
//   if (result.error) return res.status(400).json({ error: result.error });
//   res.json({ message: `Race mode updated to ${mode}.`, currentRace: result });
// });

// Обработка событий Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on("createRace", () => {
    const newRace = {
      id: races.length + 1,
      cars: [],
      status: "pending",
    };
    races.push(newRace);
    io.emit("raceAdded", newRace);
  });

  socket.on("addCarToRace", ({ raceId }) => {
    const race = races.find((r) => r.id === raceId);
    if (!race) return;
    if (race.cars.length >= 8) {
      socket.emit("errorMsg", "Cannot add more than 8 cars.");
      return;
    }
    const newCarNumber = race.cars.length + 1;
    race.cars.push({ number: newCarNumber, driver: "" });
    io.emit("raceUpdated", race);
  });

  socket.on("editCar", ({ raceId, carIndex, newNumber, newDriver }) => {
    const race = races.find((r) => r.id === raceId);
    if (!race) return;
    if (carIndex < 0 || carIndex >= race.cars.length) return;
    race.cars[carIndex].number = newNumber;
    race.cars[carIndex].driver = newDriver;
    io.emit("raceUpdated", race);
  });

  socket.on("deleteRace", ({ raceId }) => {
    races = races.filter((r) => r.id !== raceId);
    io.emit("raceDeleted", { raceId });
  });

  socket.on("startRace", () => {
    console.log("Received startRace event");
    io.emit("raceStarted", { message: "Race has started!" });
  });

  socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  });

  socket.on('changeRaceMode', ({ mode }) => {
    if (currentRace) {
      currentRace.mode = mode;
      console.log(`Changing mode to: ${mode}`);
      io.emit("raceModeUpdated", { mode });
    }
  });

  socket.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    io.emit('timerUpdate', { remainingTime: duration });
  });

  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const nextRaceData = getNextRace();
    io.emit("nextRaceActivated", nextRaceData);
  });

  socket.on('finishRace', () => {
    console.log("Race finished!");
    io.emit("raceCompleted", { message: "Race is finished!" });
  });

  socket.on('lapCompleted', (data) => {
    const { raceId, driver, car, lapTime } = data;
    lapCompleted(io, raceId, driver, car, lapTime);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

/* const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const cors = require('cors');

const app = express(); 
const server = http.createServer(app);
const devMode = process.env.DEV_MODE === 'true';
// Middleware  CORS options
const corsOptions = {
  cors: {
  origin: devMode ? '*' : 'http://localhost:3000', // allow only the frontend to connect
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'], // allowed HTTP methods
  allowedHeaders: ['Content-Type', 'x-access-key'], // allowed HTTP headers
  credentials: true,
    },
 };
// Create WebSocket-server
const io = new Server(server, corsOptions);

// races model:
let races = []; // [{ id: 1, cars: [{number:1, driver:'John'}], status:'pending' }, ...]


console.log('Backend DEV_MODE:', devMode);
console.log('Backend FRONT_DESK_KEY:', process.env.FRONT_DESK_KEY);
console.log('Backend RACE_CONTROL_KEY:', process.env.RACE_CONTROL_KEY);
console.log('Backend LAP_LINE_TRACKER_KEY:', process.env.LAP_LINE_TRACKER_KEY);

//app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(cors(corsOptions)); // apply from const io = new Server(server, { cors: {...
app.use(express.json()); //always before route handlers
app.use(express.urlencoded({ extended: true }));

// Routes and imports
const { accessControl } = require('./src/middleware/accessControl');
const { lapCompleted } = require('./src/sockets/raceControl');
const { attachSocketIO: attachSocketIORaceSessions } = require("./src/models/raceSessions");
const frontDeskRoutes = require('./src/routes/frontDesk'); // import route modules
const { createRaceControlRouter, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
//const { router: raceControlRoutes, attachSocketIO: attachSocketIORaceControl } = require('./src/routes/raceControl');
const { updateRaceMode } = require('./src/models/raceSessions');
const { assignCarsToDrivers } = require('./src/models/raceSessions');

const leaderboardRoutes = require('./src/routes/leaderboard');
const { attachSocketIO: attachSocketIOLeaderboard } = require('./src/models/leaderboard');
const lapLineTrackerRoutes = require('./src/routes/lapLineTracker');
const { attachSocketIO: attachSocketIOLapLineTracker } = require('./src/models/lapLineTracker');
const { getNextRace } = require('./src/models/raceSessions'); 

// Attach Socket.IO
attachSocketIORaceSessions(io);
attachSocketIORaceControl(io);
attachSocketIOLeaderboard(io);
attachSocketIOLapLineTracker(io);

const frontDeskKey = process.env.FRONT_DESK_KEY || 'defaultKey';// access control middleware
const raceControlKey = process.env.RACE_CONTROL_KEY || 'defaultKey';
const lapLineTrackerKey = process.env.LAP_LINE_TRACKER_KEY || 'defaultKey';
const raceControlRoutes = createRaceControlRouter(devMode);


//accessControl(app, routeConfigs); 
app.get('/', (req, res) => res.send('Welcome to Beachside Racetrack'));
app.use('/front-desk', accessControl(frontDeskKey), frontDeskRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/next-race', getNextRace);
app.use('/race-control', accessControl(raceControlKey), raceControlRoutes);
app.use('/lap-line-tracker', accessControl(lapLineTrackerKey), lapLineTrackerRoutes);
app.use('/race-flag', updateRaceMode);

app.use(express.static(path.join(__dirname, '../frontend/public'))); // serve static files

io.on('connection', (socket) => { // test real-time communication
  console.log('Client connected:', socket.id);
  //attachSocketIO(io,socket);
  //socket.emit('connectionTest', { message: 'Connection successful!' });
 
  socket.on("createRace", () => {
    const newRace = {
      id: races.length + 1,
      cars: [],
      status: "pending",
    };
    races.push(newRace);
    // send updated list of races
    io.emit("raceAdded", newRace);
  });
  socket.on("addCarToRace", ({ raceId }) => {
    const race = races.find((r) => r.id === raceId);
    if (!race) return;

    if (race.cars.length >= 8) {
      socket.emit("errorMsg", "Cannot add more than 8 cars.");
      return;
    }
    const newCarNumber = race.cars.length + 1;
    race.cars.push({ number: newCarNumber, driver: "" });

    io.emit("raceUpdated", race);
  });

  socket.on("editCar", ({ raceId, carIndex, newNumber, newDriver }) => {
    const race = races.find((r) => r.id === raceId);
    if (!race) return;

    if (carIndex < 0 || carIndex >= race.cars.length) return;

    race.cars[carIndex].number = newNumber;
    race.cars[carIndex].driver = newDriver;
    io.emit("raceUpdated", race);
  });

  socket.on("deleteRace", ({ raceId }) => {
    races = races.filter((r) => r.id !== raceId);
    io.emit("raceDeleted", { raceId });
  });
 
 
  socket.on("startRace", () => {
      console.log("Received startRace event");
      io.emit("raceStarted", { message: "Race has started!" });
  });

 socket.on('updateNeeded', () => {
    socket.emit('raceUpdated', { races: getAllRaceSessions() });
  });
  
  //listen to request on race mode changing 
  socket.on('changeRaceMode', ({mode}) => {
  //const result = updateRaceMode(mode); // Call switch mode func
  currentRace.mode = mode;
  console.log(`Changing mode to: ${mode}`);
        io.emit("raceModeUpdated", { mode });
    if (result.error) {
      socket.emit('error', { message: result.error }); //return error to client
    }   
  });

  socket.on('startTimer', (duration) => {
    console.log(`Starting timer for ${duration} seconds`);
    io.emit('timerUpdate', { remainingTime: duration });
  }); 

  socket.on('transitionToNextRace', () => {
    console.log("Transitioning to next race...");
    const nextRace = getNextRace();
    io.emit("nextRaceActivated", nextRace);
  });

  socket.on('finishRace', () => {
    console.log("Race finished!");
    io.emit("raceCompleted", { message: "Race is finished!" });
  });

   socket.on('lapCompleted', (data) => {
    const { raceId, driver, car, lapTime } = data;
    lapCompleted(io, raceId, driver, car, lapTime);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});
  
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
//console.log(`Server running at http://localhost:${PORT}`); //commented out to avoid console clutter
});
 */