//backend/src/sockets/socketServer.js

import { Server } from 'socket.io';
import { loadRaceSessions, getAllRaceSessions } from '../models/raceSessions.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from '../utils/timers.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: { origin: "*", methods: ["GET", "POST"], credentials: true },
    });

    raceData = getAllRaceSessions();
    console.log("Loaded races into WebSocket memory:", raceData);

    ioInstance.on("connection", (socket) => {
      console.log(`Client connected: ${socket.id}`);
      
      socket.emit("initialRaceData", {
        races: raceData,
        flagMode,
        currentRace,
        nextRace
      });    

      socket.on("addRace", (newRace) => {
        newRace.id = Date.now();
        raceData.push(newRace);
        ioInstance.emit("raceAdded", newRace);
      });

      socket.on("deleteRace", ({ id }) => {
        raceData = raceData.filter((race) => race.id !== id);
        ioInstance.emit("raceDeleted", { id });
      });

      socket.on("editRace", ({ id, updatedData }) => {
        console.log("Received editRace event with data:", id, updatedData);

        id = Number(id);
        console.log("Current raceData before edit:", raceData);

        const raceIndex = raceData.findIndex((race) => race.id === id);
        console.log("Searching for ID:", id, "Found Index:", raceIndex);

        if (raceIndex === -1) {
          console.error("Error: Race ID not found");
          return;
        }

        updatedData.drivers = updatedData.drivers.map(driver =>
          typeof driver === "string" ? { name: driver } : driver
        );

        raceData[raceIndex] = { ...raceData[raceIndex], ...updatedData };
        ioInstance.emit("raceUpdated", raceData[raceIndex]);

        console.log("Race successfully updated:", raceData[raceIndex]);
      });
    
      socket.on("assignCars", ({ raceId, assignments }) => {
        raceData = raceData.map((race) =>
          race.id === raceId ? { ...race, assignments } : race
        );
        ioInstance.emit("raceUpdated", { raceId, assignments });
      });

      socket.on("raceModeUpdate", (data) => {
          console.log("WebSocket received raceModeUpdate event:", data);
          ioInstance.emit("raceModeUpdate", { mode: data.mode });
      
          if (data.mode === "Finish") {
              console.log("Race has finished. Stopping all timers.");
              stopRaceTimer(ioInstance);
              stopLapTimer(ioInstance);
              ioInstance.emit("raceCompleted", { message: "Race has been completed" });
          }
      });                     

      socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        ioInstance.emit("currentRaceUpdated", race);
      });

      socket.on("activateNextRace", (race) => {
        nextRace = race;
        ioInstance.emit("nextRaceActivated", race);
      });

      socket.on('stop-timer', (socket) => {
        console.log("Received stop-timer event");
        stopRaceTimer(io);
        stopLapTimer(io);
      });
    
      socket.on('start-timer', (raceDuration) => {
        const ioInstance = getSocketInstance();
        if (!ioInstance) {
            console.error("WebSocket instance (io) is NULL when starting timer.");
            return;
        }
        startRaceTimer(ioInstance, raceDuration);
      });    
    
      socket.on('start-lap-timer', () => {
        console.log('Lap timer started');
    
        const ioInstance = getSocketInstance();
        if (!ioInstance) {
            console.error("WebSocket instance (io) is NULL when starting lap timer.");
            return;
        }
    
        startLapTimer(ioInstance);
      });
    
      socket.on('lap-completed', () => {
        console.log('Lap completed, stopping timer...');
    
        const ioInstance = getSocketInstance();
        if (!ioInstance) {
            console.error("WebSocket instance (io) is NULL when stopping lap timer.");
            return;
        }
    
        stopLapTimer(ioInstance);
        startLapTimer(ioInstance);
      });

      socket.on("disconnect", () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });

    console.log("WebSocket server initialized");
  } else {
    console.log("WebSocket server already initialized.");
  }

  return ioInstance;
}

export function getSocketInstance() {
  if (!ioInstance) {
      console.error("WebSocket instance is not initialized.");
      return null;
  }
  console.log("WebSocket instance is available.");
  return ioInstance;
}