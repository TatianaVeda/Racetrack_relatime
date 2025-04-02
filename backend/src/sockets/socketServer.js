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
  raceSessions } from '../models/raceSessions.js';
import { startRaceTimer, stopRaceTimer, startLapTimer, stopLapTimer, getTimer  } from '../utils/timer.js';

//import { lapCompleted } from './raceControl.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;
//let raceSessions = loadRaceSessions();
let isRaceRunning = false;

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

  //console.log("WebSocket initialized successfully!");

  ioInstance.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);   

    socket.on('connect_error', (err) => {
      console.error(`Connection error Socket: ${err.message}`);
    });

    socket.on("get-timer-status", () => {
      socket.emit("race-timer-update", {
        running: isRaceRunning
      });
    });    

    socket.on("addRace", (newRace) => {
      try {
        console.log("Received addRace:", newRace);
        
        // Create a properly formatted race object
        const newSession = {
          id: Date.now(), // Unique ID based on timestamp
          sessionName: newRace.sessionName,
          cars: newRace.cars || [],
          status: 'pending'
        };
        
        // Use the race sessions handler to add the race
        const allRaces = getAllRaceSessions();
        allRaces.push(newSession);
        saveRaceSessions(allRaces);
        
        console.log("Added new race:", newSession);
        
        // Notify all clients
        ioInstance.emit("raceAdded", newSession);
        ioInstance.emit("racesUpdated", allRaces);
      } catch (error) {
        console.error("Error adding race:", error);
        socket.emit("errorMsg", "Failed to add race");
      }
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

    socket.on("editRace", (data) => {
        try {
          console.log("Received editRace event:", data);
          const { raceId, sessionName, cars } = data;
          
          // Get the races from file first to ensure we have latest data
          const allRaces = getAllRaceSessions();
          
          // Find race in sessions
          const raceIndex = allRaces.findIndex(race => race.id === raceId);
          if (raceIndex === -1) {
            socket.emit("errorMsg", `Race ${raceId} not found`);
            return;
          }
      
          // Update race
          allRaces[raceIndex] = {
            ...allRaces[raceIndex],
            sessionName: sessionName || allRaces[raceIndex].sessionName,
            cars: cars || []
          };
      
          // Save all races
          saveRaceSessions(allRaces);
          
          //console.log("Updated race:", allRaces[raceIndex]);
          
          // Send individual race update
          ioInstance.emit("raceUpdated", allRaces[raceIndex]);
          
          // Send full race list update
          ioInstance.emit("racesUpdated", allRaces);
      
        } catch (error) {
          console.error("Error editing race:", error);
          socket.emit("errorMsg", "Failed to update race");
        }
    });
      
    socket.on('requestRaces', () => {
      try {        
        const allRaces = getAllRaceSessions();
        //console.log("All races from database:", allRaces);
        
        const activeRace = allRaces.find(race => race.status === 'started');
        
        const pendingRaces = allRaces.filter(race => race.status === 'pending');
        
        //console.log("Active race:", activeRace);
        //console.log("Pending races:", pendingRaces);
        
        socket.emit('initialRaceData', {
          races: allRaces,
          currentRace: activeRace || null, // Only set if a race is actually started
          nextRace: pendingRaces[0] || null // First pending race is next
        });
      } catch (error) {
        console.error("Error handling requestRaces:", error);
      }
    });
    
    socket.on("assignCars", ({ raceId, assignments }) => {
      const updated = assignCarsToDrivers(raceId, assignments);
      if (updated.error) {
        socket.emit("errorMsg", updated.error);
        return;
      }
      
      ioInstance.emit('raceUpdated', { races: getAllRaceSessions() });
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
        //ioInstance.emit("nextRaceActivated", race);
      });
      
    socket.on("startRace", (data) => {
        try {
          console.log("Received startRace for:", data);
          const raceId = parseInt(data?.raceId);
          
          if (!raceId) {
            socket.emit("errorMsg", "Invalid race ID");
            return;
          }
          
          // Get all races
          const allRaces = getAllRaceSessions();
          
          // Find the race to start
          const raceIndex = allRaces.findIndex(r => r.id === raceId);
          
          if (raceIndex === -1) {
            socket.emit("errorMsg", `Race ${raceId} not found`);
            return;
          }
          
          // Update race status
          allRaces[raceIndex].status = 'started';
          allRaces[raceIndex].startTime = new Date().toISOString();
          
          // Save updated races
          saveRaceSessions(allRaces);
          
          // Define race duration
          const isDev = process.env.NODE_ENV === 'development';
          const raceDuration = isDev ? 60 : 600; // 1 min for dev, 10 min for prod
          
          // Start the timers using your imported utility functions
          startRaceTimer(ioInstance, raceDuration);
          startLapTimer(ioInstance);
          
          // Notify all clients
          ioInstance.emit("currentRaceUpdated", allRaces[raceIndex]);
          ioInstance.emit("racesUpdated", allRaces);
          ioInstance.emit("raceModeUpdate", { mode: "Safe" });
          ioInstance.emit("race-status-update", { status: "started" });
          
          console.log("Race started successfully:", allRaces[raceIndex]);
          
        } catch (error) {
          console.error("Error starting race:", error);
          socket.emit("errorMsg", "Failed to start race");
        }
    });

    socket.on("stopRace", () => {
      try {
        console.log("Received endRace request");
        
        // Stop the timers
        stopRaceTimer(ioInstance);
        stopLapTimer(ioInstance);
        
        // Get all races
        const allRaces = getAllRaceSessions();
        
        // Find the current race (the one with status 'started')
        const currentRaceIndex = allRaces.findIndex(r => r.status === 'started');
        
        if (currentRaceIndex !== -1) {
          // Mark the race as ended
          allRaces[currentRaceIndex].status = 'ended';
          allRaces[currentRaceIndex].endTime = new Date().toISOString();
          
          // Save updated races
          saveRaceSessions(allRaces);
          
          // Notify clients
          ioInstance.emit("racesUpdated", allRaces);
          ioInstance.emit("race-status-update", { status: "ended" });
        }
        
      } catch (error) {
        console.error("Error ending race:", error);
        socket.emit("errorMsg", "Failed to end race");
      }
    });    

    // socket.on("lapCompleted", ({ raceId, car, driver, lapTime }) => {
    //     lapCompleted(ioInstance, raceId, car, driver, lapTime);
    //   });

    socket.on("initialRaceData", (data) => {
        console.log("Received initial race data:", data);
    
        setRaces(data.races || []);
        setCurrentRace(data.currentRace || null);
        setNextRace(data.nextRace || null);
      });    

    // socket.on("requestRaceData", () => {
    //     console.log("Sending race data...");
        
    //     let currentRace = raceData.find(race => race.status === "started");
    
    //     ioInstance.emit("initialRaceData", {
    //         races: raceData,
    //         currentRace: currentRace || null,
    //         nextRace: raceData.find(race => race.status === "pending") || null
    //     });
    //   });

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
};