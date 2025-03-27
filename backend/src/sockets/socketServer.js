//backend/src/sockets/socketServer.js

import { Server } from 'socket.io';

import {  addRaceSession, 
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
  } from '../models/raceSessions.js';

import { lapCompleted } from './raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from '../utils/timer.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;
//let raceSessions = loadRaceSessions();
let isRaceRunning = false;

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: {
      //origin: 'http://localhost:3000'|| process.env.REACT_APP_URL, 
      origin: ["http://localhost:3000", "*"],//process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
      methods: ['GET', 'HEAD','PUT', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
      credentials: true,
     },
    });    
    //console.log("Loaded races into WebSocket memory:", raceData);

    /* ioInstance.on("connection", (socket) => {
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
        ioInstance.emit("currentRaceUpdated", currentRace);
         });*/   
         
    raceData = getAllRaceSessions();
    console.log("Loaded races into WebSocket memory:", raceData);

    ioInstance.on("connection", (socket) => {
        console.log(`Socket connected🔌: ${socket.id}`);
         
    socket.on('connect_error', (err) => {
        console.error(`❌ Connection error Socket: ${err.message}`);
      });

      socket.on("get-timer-status", () => {
        socket.emit("race-timer-update", {
          running: isRaceRunning
        });
      });

    socket.on("requestRaces", () => {
        raceData = getAllRaceSessions();
          socket.emit("initialRaceData", {
            races: raceData,
            flagMode: flagMode,
            currentRace: currentRace || (raceData.length > 0 ? raceData[0] : null),
            nextRace: nextRace
            });
        });   //console.log(`New WebSocket connection: ${socket.id}`);
      
    socket.on("startRace", () => {
        console.log("Received startRace event. Checking currentRace...");
        
        ioInstance.emit("raceStarted", { message: "Race has started!" });
        isRaceRunning = true;
        if (!currentRace) {
            if (raceData && raceData.length > 0) {
            currentRace = raceData[0];  // Set the first race as default
            console.log("No currentRace set, defaulting to:", currentRace);
            const newRace = setCurrentRace(currentRace.id, 'Safe');
            if (!newRace) {
              console.error("Error: Failed to set the default race.");
              return;
            }
            currentRace = newRace;
          } else { 
          console.error("Error: No race available to start!");
          return;
          }
        }
        currentRace.status = "started";
        saveRaceSessions(raceData);
        console.log("Race started, emitting currentRaceUpdated:", currentRace);
        ioInstance.emit("currentRaceUpdated", currentRace);// Emit the current race to all clients
        });
         
    socket.on('raceFinished', () => {
          markRaceAsCompleted(mode)
          console.log("Race finished!");
          io.emit("raceCompleted", { message: "Race is finished!" });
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
          return;
          }
          console.log("Received editRace event with data:", id, updated);
        ioInstance.emit("raceUpdated", updated);
        });  
      
    socket.on("assignCars", ({ raceId, assignments }) => {
        assignments = assignments.map(({ carNumber, driver }) => ({ carNumber, driver }));
        const updated = assignCarsToDrivers(raceId, assignments);
         if (updated.error) {
            socket.emit("errorMsg", updated.error);
            return;
          }
          raceData = raceData.map((race) => {
          if (race.id  === raceId) {
        race.id === raceId ? { ...race, assignments } : race }
        });   
        ioInstance.emit("raceUpdated", updated);
      });
 
    /* socket.on("updateFlagMode", (mode) => {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      });    */

    socket.on('changeRaceMode', (mode) => {
      const result = updateRaceMode(mode);
      if (result.error) {
        ioInstance.emit('error', { message: result.error });
        return;
      }
      console.log(`Changing RaceMode from client to: ${mode}`);
      
      if (currentRace) {
        currentRace.mode = mode; // Update the mode in the current race
      }
    
      if (mode === "Finish") {
        console.log("Race has finished. Stopping all timers.");
        stopRaceTimer(ioInstance);
        stopLapTimer(ioInstance);
        ioInstance.emit("raceCompleted", { message: "Race has been completed" });
      }
    
      ioInstance.emit("raceModeUpdate", { mode }); // Emit only once
    });

    socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        ioInstance.emit("currentRaceUpdated", currentRace);
      });

    socket.on("activateNextRace", (race) => {
        nextRace = race;
        ioInstance.emit("nextRaceActivated", nextRace);
      });
      
    function handleLapCompleted(data) {
        console.log("lapCompleted event received!", data);
        lapCompleted(io, data.raceId, data.car, data.driver, data.lapTime);
         }
         socket.emit("lapCompleted", { status: "received" });
         //socket.on("lapCompleted", handleLapCompleted);
         socket.off("lapCompleted", handleLapCompleted); 

    /* socket.on('lap-completed', () => {
      console.log('Lap completed, stopping timer...');
        stopLapTimer(ioInstance);
        startLapTimer(ioInstance);
      }); */
      
    socket.on('lapCompleted', (data) => {
      const { raceId, car, driver, lapTime } = data;
     //console.log("lapCompleted event received!", data);
      lapCompleted(ioInstance, raceId, car, driver, lapTime);
     // socket.emit("lapCompleted", { status: "received" });
    });
    
    /* function handleLapCompleted(data) {
        console.log("lapCompleted event received!", data);
        lapCompleted(ioInstance, data.raceId, data.car, data.driver, data.lapTime);
         }        
         socket.on("lapCompleted", handleLapCompleted);
         socket.off("lapCompleted", handleLapCompleted); */ 
    
    socket.on("requestLeaderboard", () => {
        console.log("Leaderboard requested...");
        socket.emit("leaderboardFetched", getLeaderboard());
      });

    socket.on("raceEndedMessage", (data) => {
        console.log("Race Ended Event:", data);
        socket.emit("raceEndedMessage", data);
      });
      
      
    socket.on('updateNeeded', () => {
        ioInstance.emit('raceUpdated', { races: getAllRaceSessions() });
        });   
    
    socket.on('stop-timer', () => {
      console.log("Received stop-timer event");
      stopRaceTimer(ioInstance); // Ensure this function stops the race timer
      stopLapTimer(ioInstance); // Stop the lap timer as well
      isRaceRunning = false; // Update the race running state
      ioInstance.emit("race-timer-update", { type: 'race', time: 0, isRunning: false }); // Notify clients
      console.log("Race timer stopped and update emitted");
    });

    socket.on('start-timer', (raceDuration) => {
      console.log("start-timer event with duration:", raceDuration);
        startRaceTimer(ioInstance, raceDuration)
      });
      
    socket.on('start-lap-timer', () => {
        console.log('Lap timer started');
        startLapTimer(ioInstance);
      });
      
    socket.on('transitionToNextRace', () => {
        console.log("Transitioning to next race...");
        const nextRace = transitionToNextRace(); // raceSessions.js
      if (nextRace.error) {
        //socket.emit('errorMsg', next.error);
      } else {
        ioInstance.emit('nextRaceActivated', nextRace);
      }    
      });     

    socket.on('finishRace', () => {
        console.log("Race finished!");
        ioInstance.emit("raceCompleted", { message: "Race is finished!" });
      });
      socket.on("stopRace", () => {
        stopRaceTimer(ioInstance);
        isRaceRunning = false;
        ioInstance.emit("race-timer-update", {
          running: false
        });    
        console.log("Race stopped — timer update emitted");
      });   
    
   /*  ioInstance.on("connection", (socket) => {
        console.log(`New WebSocket connection: ${socket.id}`);
    
        if (!currentRace && raceData.length > 0) {
            currentRace = raceData[0];  // Set the first race as default
            console.log("No currentRace set, defaulting to:", currentRace);
        }      
        ioInstance.emit("currentRaceUpdated", currentRace); 
        });   */
        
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
        console.log(`Socket disconnected: ${socket.id}`);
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
    };