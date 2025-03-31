//backend/src/sockets/socketServer.js

import { Server } from 'socket.io';

import { 
  addRaceSession, 
  getAllRaceSessions,
  assignCarsToDrivers,
  deleteRaceSession,
  editRaceSession,
  loadRaceSessions,
  saveRaceSessions,
  setCurrentRace,
  getCurrentRace,
  updateRaceMode,
  markRaceAsCompleted,
  getNextRace, 
  transitionToNextRace,
  raceSessions 
} from '../models/raceSessions.js';

import { 
  startRaceTimer, 
  stopRaceTimer, 
  startLapTimer, 
  stopLapTimer,
  getLapTimerStatus,
  getRaceTimerStatus 
} from '../utils/timer.js';

// Socket.io instance
let ioInstance = null;
let isRaceRunning = false;

// Initialize race sessions
loadRaceSessions();

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true
      }
    });

    ioInstance.on("connection", (socket) => {
      console.log(`Client connected: ${socket.id}`);
      
      // Request race data
      socket.on('requestRaces', () => {
        try {
          const allRaces = getAllRaceSessions();
          const currentRace = getCurrentRace();
          const nextRace = getNextRace();
          
          socket.emit('initialRaceData', {
            races: allRaces,
            currentRace: currentRace,
            nextRace: nextRace
          });
        } catch (error) {
          console.error("Error handling requestRaces:", error);
        }
      });
      
      // Add a new race
      socket.on("addRace", (newRace) => {
        try {
          console.log("Received addRace:", newRace);
          const race = addRaceSession(newRace.sessionName);
          ioInstance.emit("raceAdded", race);
          ioInstance.emit("racesUpdated", getAllRaceSessions());
        } catch (error) {
          console.error("Error adding race:", error);
          socket.emit("errorMsg", "Failed to add race");
        }
      });
      
      // Delete a race
      socket.on("deleteRace", ({ id }) => {
        try {
          console.log("Deleting race:", id);
          deleteRaceSession(id);
          ioInstance.emit("raceDeleted", { id });
          ioInstance.emit("racesUpdated", getAllRaceSessions());
        } catch (error) {
          console.error("Error deleting race:", error);
          socket.emit("errorMsg", "Failed to delete race");
        }
      });
      
      // Edit a race
      socket.on("editRace", (data) => {
        try {
          console.log("Editing race:", data);
          const updatedRace = editRaceSession(data.raceId, {
            sessionName: data.sessionName,
            cars: data.cars
          });
          
          ioInstance.emit("raceUpdated", updatedRace);
          ioInstance.emit("racesUpdated", getAllRaceSessions());
        } catch (error) {
          console.error("Error editing race:", error);
          socket.emit("errorMsg", "Failed to edit race");
        }
      });
      
      // Assign cars to drivers
      socket.on("assignCars", ({ raceId, assignments }) => {
        try {
          console.log("Assigning cars for race:", raceId, assignments);
          const updatedRace = assignCarsToDrivers(raceId, assignments);
          ioInstance.emit("raceUpdated", updatedRace);
          ioInstance.emit("racesUpdated", getAllRaceSessions());
        } catch (error) {
          console.error("Error assigning cars:", error);
          socket.emit("errorMsg", "Failed to assign cars");
        }
      });
      
      // Start a race
      socket.on("startRace", (data) => {
        try {
          console.log("Starting race:", data);
          const raceId = parseInt(data?.raceId);
          
          if (!raceId) {
            socket.emit("errorMsg", "Invalid race ID");
            return;
          }
          
          // Set as current race and start with Safe mode
          const currentRace = setCurrentRace(raceId, 'Safe');
          
          if (!currentRace) {
            socket.emit("errorMsg", "Failed to set current race");
            return;
          }
          
          // Start timers
          const isDev = process.env.NODE_ENV === 'development';
          const raceDuration = isDev ? 60 : 600; // 1 min for dev, 10 min for prod
          isRaceRunning = true;
          
          startRaceTimer(ioInstance, raceDuration);
          startLapTimer(ioInstance);
          
          // Notify clients
          ioInstance.emit("currentRaceUpdated", currentRace);
          ioInstance.emit("racesUpdated", getAllRaceSessions());
          ioInstance.emit("raceModeUpdate", { mode: "Safe" });
          ioInstance.emit("raceStarted", { message: "Race has started!" });
          
          console.log("Race started successfully:", currentRace);
        } catch (error) {
          console.error("Error starting race:", error);
          socket.emit("errorMsg", "Failed to start race");
        }
      });
      
      // Update flag/race mode
      socket.on("updateRaceMode", (data) => {
        try {
          const { mode } = data;
          console.log("Updating race mode:", mode);
          
          if (!mode) {
            socket.emit("errorMsg", "Invalid race mode");
            return;
          }
          
          updateRaceMode(mode);
          ioInstance.emit("raceModeUpdate", { mode });
        } catch (error) {
          console.error("Error updating race mode:", error);
          socket.emit("errorMsg", "Failed to update race mode");
        }
      });
      
      // Record lap completion
      socket.on("lapCompleted", (data) => {
        try {
          const { carNumber } = data;
          console.log("Lap completed for car:", carNumber);
          
          // Broadcast to all clients
          ioInstance.emit("lapRecorded", {
            carNumber,
            timestamp: new Date().toISOString()
          });
        } catch (error) {
          console.error("Error recording lap:", error);
          socket.emit("errorMsg", "Failed to record lap");
        }
      });
      
      // Get timer status
      socket.on("get-timer-status", () => {
        const raceTimer = getRaceTimerStatus();
        const lapTimer = getLapTimerStatus();
        
        socket.emit("race-timer-update", raceTimer);
        socket.emit("timer-update", lapTimer);
      });
      
      // Handle disconnection
      socket.on("disconnect", () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });
  }
  
  return ioInstance;
}

export function getSocketInstance() {
  return ioInstance;
}