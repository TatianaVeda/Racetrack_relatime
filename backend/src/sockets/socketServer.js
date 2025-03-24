//backend/src/sockets/socketServer.js

import { Server } from 'socket.io';
import { addRaceSession, 
   getAllRaceSessions, 
  deleteRaceSession,
  editRaceSession,
  assignCarsToDrivers,
  loadRaceSessions,
  saveRaceSessions,
  getNextRace, 
  setCurrentRace,
  getRaceData,
  saveRaceData } from '../models/raceSessions.js';

import { lapCompleted } from './raceControl.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;
let raceSessions = loadRaceSessions();

export function attachSocketIO(ioInstance) {
  ioInstance = ioInstance;
  console.log("WebSocket instance initialised.");
}

export function initSocket(server) {
  ioInstance = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
  });

  console.log("WebSocket initialized successfully!");

  ioInstance.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);   

    socket.on('connect_error', (err) => {
      console.error(`Connection error Socket: ${err.message}`);
    });
      
    socket.on("requestRaces", () => {
        raceData = getAllRaceSessions();
        socket.emit("initialRaceData", {
          races: raceData,
          flagMode: flagMode,
          currentRace: currentRace || (raceData.length > 0 ? raceData[0] : null),
          nextRace: nextRace
        });    
      });     

    socket.on("addRace", (newRace) => {
        const newSession = addRaceSession(newRace.sessionName);
        newRace.id = Date.now();
        raceData.push(newRace);
        ioInstance.emit("raceAdded", newSession);
      }); 

    socket.on("deleteRace", ({ id }) => {
        const deleted = deleteRaceSession(id);
        if (!deleted) {
          socket.emit("errorMsg", `Race ${id} not found`);
          return;
        }
        //raceData = raceData.filter((race) => race.id !== id);
        ioInstance.emit("raceDeleted", { id });
      });

    socket.on("editRace", ({ id, updatedData }) => {
        const updated = editRaceSession(id, updatedData);
      if (updated.error) {
        socket.emit("errorMsg", updated.error);
        return;}
        console.log("Received editRace event with data:", id, updated);
      ioInstance.emit("raceUpdated", updated);
      });  
      /*id = Number(id);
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
         console.log("Race successfully updated:", updatedData);
      */
    
    socket.on("assignCars", ({ raceId, assignments }) => {
        const updated = assignCarsToDrivers(raceId, assignments);
         if (updated.error) {
            socket.emit("errorMsg", updated.error);
            return;
          }
        raceData = raceData.map((race) => {
          if (race.id  === raceId) {
        race.id === raceId ? { ...race, assignments } : race }
        });
        //ioInstance.emit("raceUpdated", updated);
        ioInstance.emit("raceUpdated", { raceId, assignments });
      });

    socket.on("updateFlagMode", (mode) => {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      }); 

    socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        ioInstance.emit("currentRaceUpdated", currentRace);
      });

    socket.on("activateNextRace", (race) => {
        nextRace = race;
        ioInstance.emit("nextRaceActivated", race);
      });
      
    socket.on("startRace", () => {
        console.log("Received startRace event");
        if (!currentRace) {
            console.error("Error: No race available to start!");
            return;
        }
        currentRace.status = "started";
        saveRaceData(raceData);
        ioInstance.emit("currentRaceUpdated", currentRace);
    });

    socket.on("lapCompleted", ({ raceId, car, driver, lapTime }) => {
        lapCompleted(ioInstance, raceId, car, driver, lapTime);
      });

    socket.on("initialRaceData", (data) => {
        console.log("Received initial race data:", data);
    
        setRaces(data.races || []);
        setCurrentRace(data.currentRace || null);
        setNextRace(data.nextRace || null);
      });    

    socket.on("requestRaceData", () => {
        console.log("Sending race data...");
        
        let currentRace = raceData.find(race => race.status === "started");
    
        ioInstance.emit("initialRaceData", {
            races: raceData,
            currentRace: currentRace || null,
            nextRace: raceData.find(race => race.status === "pending") || null
        });
      });

    socket.on("connect_error", (err) => {
        console.error(`Connection error: ${err.message}`);
    });   
    
    socket.on("disconnect", () => {
        console.log(`WebSocket disconnected: ${socket.id}`);
      });
    });
    console.log("WebSocket initialised.");    
  }

export function getSocketInstance() {
    if (!ioInstance) {
      console.error("WebSocket instance is not initialized.");
      return null;
    }
    return ioInstance;
  }