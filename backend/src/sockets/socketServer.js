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
  } from '../models/raceSessions.js';

import { lapCompleted } from './raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer } from '../utils/timer.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;
let raceSessions = [];
let isRunning = false;
// Loading state on server start
//loadRaceSessions();
raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());

// Saving state when server terminates
process.on('SIGINT', () => {
  saveRaceSessions();
  console.log('Server state saved. Exiting...');
  process.exit();
});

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
    raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());     
    //raceData = getAllRaceSessions();
    //console.log("Loaded races into WebSocket memory:", JSON.stringify(raceSessions, null, 2));

    ioInstance.on("connection", (socket) => {
        console.log(`Socket connected🔌: ${socket.id}`);
         
    socket.on('connect_error', (err) => {
        console.error(`Connection error Socket: ${err.message}`);
      });

      socket.on("get-timer-status", () => {
        socket.emit("timer-update", {
          isRunning: isRunning
        });
    });

    socket.on("requestRaces", () => {
        raceData = getAllRaceSessions();
        const currentRace = getCurrentRace();
        //const nextRace = getNextRace();
        //let currentRace = raceSessions.find(race => race.status === "active");
        //raceData.find(race => race.status === "active");
        console.log("Current raceSessions:", raceSessions);
        console.log("Current currentRace:", currentRace);
        
        socket.emit("initialRaceData", {
            races: raceSessions,
            flagMode: flagMode,
            currentRace: currentRace || null,
            nextRace: nextRace || null,
            });
    });

    socket.on("startRace", () => {
      const race = getCurrentRace();
      if (!race || race.status === "completed") {
        console.log("No valid race found to start.");
        return;
      }
    
      race.status = "active";
      race.startTime = new Date().toISOString();
      race.isRunning = true;
    
      startRaceTimer(ioInstance, 600); //actual timer logic needs to be implemented
      ioInstance.emit("raceStarted", race);
      saveRaceSessions();
    });    

socket.on("force-start-timer", (data) => {
  console.log("Force start timer received", data);
  startRaceTimer(ioInstance, data.duration || 600);
  ioInstance.emit("timer-update", {
    isRunning: true,
    type: 'race',
    time: data.duration || 600,
    timeRemaining: data.duration || 600
  });
  
  console.log("Force start timer complete");
    });
         
    socket.on('raceFinished', () => {
      if (currentRace && currentRace.status === "completed") {
        console.log("Race already completed. Skipping transition.");
        return;
      } 
      const completedRace = markRaceAsCompleted(); //explicitly finish the current race
    
      if (completedRace.error) {
        console.error(completedRace.error);
        return;
      }    
      stopRaceTimer(ioInstance);  
      stopLapTimer(ioInstance);
      
      ioInstance.emit("raceCompleted", {
        message: "Race is finished!", 
        raceId: completedRace.id,
        sessionName: completedRace.sessionName,
        status: completedRace.status,
      });
    
      const nextRace = transitionToNextRace(ioInstance);
      if (nextRace) {
        console.log("Transitioned to next race:", nextRace.id);
        currentRace = nextRace; //important
        ioInstance.emit("currentRaceUpdated", currentRace); // inform frontend
      } else {
        currentRace = null;
        ioInstance.emit("currentRaceUpdated", null);
        console.log("No next race available.");
      }
    });
    

    socket.on("stopRace", () => {
        if (isRunning) { 
        stopRaceTimer(ioInstance);
        isRunning = false;
        ioInstance.emit("timer-update", {
          isRunning: false
        });    
        console.log("Race stopped — timer update emitted");
        }
         });
  
    socket.on("addRace", (newRace) => {
        const newSession = addRaceSession(newRace.sessionName);
        if (newSession.error) {
          socket.emit("errorMsg", newSession.error);
          return;
        }
         /*newRace.id = Date.now();
         const race = {
          id: raceSessions.length + 1,
          sessionName: newRace.sessionName || `Race ${Date.now()}`,
          cars: newRace.cars || [],
          status: 'pending',
        }; 
        raceSessions.push(race);*/
        //saveRaceSessions(); 
        console.log("New race session added:", newSession);
    //ioInstance.emit("raceAdded", newSession);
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
      console.log(`Assigning cars to race ${raceId}:`, assignments);  
      //assignments = assignments.map(({ carNumber, driver }) => ({ carNumber, driver }));
        const updated = assignCarsToDrivers(raceId, assignments);
         if (updated.error) {
            socket.emit("errorMsg", updated.error);
            return;
          }
         /*  raceSessions =  raceSessions.map((race) => {
          if (race.id  === raceId) {
        race.id === raceId ? { ...race, assignments } : race }
        }); */
        ioInstance.emit("raceUpdated", updated);
      });
 
     socket.on("updateFlagMode", (mode) => {
      if (flagMode !== mode) {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      }
      });   

     socket.on('changeRaceMode', (mode) => {
      const result = updateRaceMode(mode);
      if (result.error) {
        ioInstance.emit('error', { message: result.error });
        return;
      }
      
      if (flagMode !== mode) {
        flagMode = mode;
        console.log(`Changing RaceMode from client to: ${mode}`);
        ioInstance.emit("raceModeUpdate", { mode }); // Emit only once
      } 

      if (mode === "Finish" && currentRace && currentRace.status !== "completed") {
        currentRace.status = 'completed';
        currentRace.endTime = new Date().toISOString();
        saveRaceSessions();
        currentRace = null;
        
        ioInstance.emit("raceCompleted", {
          message: "Race has been completed",
          raceId: currentRace.id, 
          sessionName: currentRace.sessionName,
          status: currentRace.status,
          endTime: currentRace.endTime,
        });
      
        stopRaceTimer(ioInstance);
        stopLapTimer(ioInstance);
      
        currentRace = null;
        ioInstance.emit("currentRaceUpdated", null);
      }      

      const completedRace = getCurrentRace(); // get current race
      if (completedRace) {
       completedRace.status = 'completed'; // update status
       completedRace.endTime = new Date().toISOString(); // Add end time       
       saveRaceSessions(); 
       currentRace = null;
        ioInstance.emit("raceCompleted", {
          message: "Race has been completed",
          raceId: completedRace.id, 
          sessionName: completedRace.sessionName,
          status: completedRace.status,
          endTime: completedRace.endTime,
          });
        } else {
          currentRace = null;
          console.warn("No current race to mark as completed.");
          console.log("No pending race found during server initialization.");
          return;
        }
      ioInstance.emit("timer-update", { type: 'race', time: 0, isRunning: false });
      
      console.log(`Changing RaceMode from client to: ${mode}`);
    ioInstance.emit("raceModeUpdate", { mode }); // Emit only once
    }); 

    socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        saveRaceSessions(); 
        //ioInstance.emit("currentRaceUpdated", currentRace);
      }); 
        
   /*  function handleLapCompleted(data) {
        console.log("lapCompleted event received!", data);
        lapCompleted(ioInstance, data.raceId, data.car, data.driver, data.lapTime);
         } */
        //socket.emit("lapCompleted", { status: "received" });
         //socket.off("lapCompleted", handleLapCompleted);
                
    socket.on('lapCompleted', (data) => {
        const { raceId, car, driver, lapTime } = data;
        if (!isRunning) {
          console.warn(`Race ${raceId} is not started yet. Ignoring lap.`);
          return;
        }
        const race = raceSessions.find((race) => race.id === raceId && (race.status === "active" || race.status === "pending"));
        // if (!race) {
        //   console.warn(`Race ${raceId} is not active. Ignoring lap.`);
        //   return;
        // }      
        lapCompleted(ioInstance, raceId, car, driver, lapTime);
    });
      
    /* socket.on('lap-completed', () => {
      console.log('Lap completed, stopping timer...');
        stopLapTimer(ioInstance);
        startLapTimer(ioInstance);
      }); */
      
   
    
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
      stopRaceTimer(ioInstance);
      isRunning = false;
      ioInstance.emit("timer-update", { isRunning: false });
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
    
      const nextRace = transitionToNextRace(ioInstance);
      if (nextRace) {
        console.log("Next race activated:", nextRace);
        currentRace = nextRace;
      } else {
        console.log("No next race available.");
        currentRace = null;
      }
    });     
 
    // socket.on("get-timer-status", () => {
    //     socket.emit("timer-update", { isRunning: isRaceRunning });
    //     });   
         
    socket.on("connect_error", (err) => {
        console.error(`Connection error: ${err.message}`);
        });       
    socket.on("disconnect", () => {
        console.log(`Socket disconnected: ${socket.id}`);
        });     
      });
      //console.log("WebSocket server initialized");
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