//backend/src/sockets/socketServer.js

import { Server } from 'socket.io';
import {  addRaceSession, 
   getAllRaceSessions, 
  deleteRaceSession,
  editRaceSession,
  assignCarsToDrivers,
  loadRaceSessions,
  saveRaceSessions,
  getNextRace, 
  setCurrentRace, } from '../models/raceSessions.js';

let ioInstance = null;
let raceData = [];
//let flagMode = null;
let currentRace = null;
let nextRace = null;

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: {
      //origin: 'http://localhost:3000',//|| process.env.REACT_APP_URL, 
      origin: ["http://localhost:3000", "*"],//process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
      methods: ['GET', 'PUT', 'POST', 'DELETE'],
      credentials: true,
     },
    });

    raceData = getAllRaceSessions();
    //console.log("Loaded races into WebSocket memory:", raceData);

    ioInstance.on("connection", (socket) => {
      console.log(`Socket connected🔌: ${socket.id}`);

      socket.on('connect_error', (err) => {
        console.error(`❌ Connection error Socket: ${err.message}`);
      });

      socket.emit("initialRaceData", {
        races: raceData,
        //flagMode,
        currentRace,
        nextRace
      });    

      socket.on("addRace", (newRace) => {
        const newSession = addRaceSession(newRace.sessionName);
        newRace.id = Date.now();
        raceData.push(newRace);
        ioInstance.emit("raceAdded", newSession);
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

       /*  updatedData.drivers = updatedData.drivers.map(driver =>
          typeof driver === "string" ? { name: driver } : driver
        );
 
        raceData[raceIndex] = { ...raceData[raceIndex], ...updatedData };
        ioInstance.emit("raceUpdated", raceData[raceIndex]);*/
        ioInstance.emit("raceUpdated", updated);

        console.log("Race successfully updated:", raceData[raceIndex]);
      });
    
      socket.on("assignCars", ({ raceId, assignments }) => {
        raceData = raceData.map((race) =>
          race.id === raceId ? { ...race, assignments } : race
        );
        ioInstance.emit("raceUpdated", { raceId, assignments });
      });

      socket.on("updateFlagMode", (mode) => {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      });

      socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        ioInstance.emit("currentRaceUpdated", race);
      });

      socket.on("activateNextRace", (race) => {
        nextRace = race;
        ioInstance.emit("nextRaceActivated", race);
      });

      socket.on("startRace", () => {
        console.log("Attempting to start race. Checking currentRace...");
    
        if (!currentRace && raceData.length > 0) {
            currentRace = raceData[0];  // Set first race if none is active
            console.log("No current race was set. Defaulting to:", currentRace);
        }
    
        if (!currentRace) {
            console.error("Error: No race available to start!");
            return;
        }
    
        console.log("Race started, emitting currentRaceUpdated:", currentRace);
        ioInstance.emit("currentRaceUpdated", currentRace);
      });        

      ioInstance.on("connection", (socket) => {
        console.log(`New WebSocket connection: ${socket.id}`);
    
        if (!currentRace && raceData.length > 0) {
            currentRace = raceData[0];  // Set the first race as default
            console.log("No currentRace set, defaulting to:", currentRace);
        }
    
        // Emit the current race to all clients
        console.log("Sending currentRaceUpdated event:", currentRace);
        ioInstance.emit("currentRaceUpdated", currentRace); 
      });    
    
      socket.on("disconnect", () => {
        console.log(`WebSocket disconnected: ${socket.id}`);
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
  return ioInstance;
}