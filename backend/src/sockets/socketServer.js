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
import { 
    getLeaderboard, 
    resetLeaderboard, 
    updateLeaderboard 
  } from '../models/leaderboard.js';
import { lapCompleted } from './raceControl.js';
import { startRaceTimer, startLapTimer, stopLapTimer, stopRaceTimer, } from '../utils/timer.js';

let ioInstance = null;
let raceData = [];
let raceTimer = 0;
let flagMode = null;
let currentRace = null;
let nextRace = null;
let raceSessions = [];
let validRace = raceData[0];
//let isRunning = false;
let isLapRunning = false;
let isRunning = false; //currentRace && currentRace.status === "active";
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
    console.log("Loaded races into WebSocket memory:", JSON.stringify(raceSessions, null, 2));

    ioInstance.on("connection", (socket) => {
        console.log(`Socket connected🔌: ${socket.id}`);
         
    socket.on('connect_error', (err) => {
        console.error(`❌ Connection error Socket: ${err.message}`);
      });

      socket.on("get-timer-status", () => {
        socket.emit("timer-update", {
          type: 'race',
          time: raceTimer, 
          isRunning: isRunning,
        });
      }); 

    socket.on("requestRaces", () => {
        //raceData = getAllRaceSessions();
        const currentRace = getCurrentRace();
        const nextRace = getNextRace();
        //let currentRace = raceSessions.find(race => race.status === "active");
        //raceData.find(race => race.status === "active");
        //console.log("Current raceSessions:", raceSessions);
        //console.log("Current currentRace:", currentRace);
        
        socket.emit("initialRaceData", {
            races: raceSessions,
            flagMode: flagMode,
            currentRace: currentRace || null,
            nextRace: nextRace || null,
            });
        });   
    
    socket.on("startRace", () => {
         console.log("Starting race...");
         const availableRaces = getAllRaceSessions();
         if (!availableRaces || availableRaces.length === 0) {
           console.error("Error: No race available to start!");
           return;
         }
         const validRace = availableRaces[0];
         currentRace = setCurrentRace(validRace.id, "Safe");
         if (!currentRace) {
           console.error("Error: Failed to set the default race.");
           return;
         }
         ioInstance.emit("currentRaceUpdated", currentRace); // Отправляем обновление текущей гонки
         startRaceTimer(ioInstance, 600); // Запускаем таймер
       });

    socket.on("get-timer-status", () => {
       socket.emit("timer-update", { type: "race", isRunning: isRunning });
      /*  const currentRace = getCurrentRace();
        console.log("Received startRace event. Checking currentRace...");
         ioInstance.emit("raceStarted", { message: "Race has started!" });
                
        if (!currentRace  ) {
             console.warn("No valid race found to set as currentRace.");
             console.log("No pending race found during server initialization.");
             return;
            }                      
           currentRace.status = "active";
           currentRace.isRunning = true;
         //}saveRaceSessions(); 
        const raceTimer = 600;
        console.log(`Race ${currentRace.id} started, emitting currentRaceUpdated:`, currentRace);
        ioInstance.emit("currentRaceUpdated", currentRace);// Emit the current race to all clients
        ioInstance.emit("timer-update", { type: "race",  time: raceTimer, isRunning: true });
        startRaceTimer(ioInstance, raceTimer);
        startLapTimer(ioInstance); */
      });
         
    socket.on('raceFinished', () => {
      if (currentRace && currentRace.status === "completed") {
        console.log("Race already completed. Skipping transition.");
        return;
      }      
      const completedRace = markRaceAsCompleted();
      if (completedRace.error) {
        console.error(completedRace.error);
        return;
      }
      stopRaceTimer(ioInstance);  
      console.log("Race finished!");

       ioInstance.emit("raceCompleted", {
             message: "Race is finished!", 
             raceId: completedRace.id,
             sessionName: completedRace.sessionName,
             status: completedRace.status,
           });
          currentRace = null; 
          const nextRace = transitionToNextRace();
          if (!nextRace) {
            //console.log("SOCKET: raceFinished triggered.Transitioned to next race:", nextRace.id);
           // ioInstance.emit("nextRaceActivated", { ...nextRace, source: "raceFinished" });
            console.log("No next race available.");
            return;
          }        
      });

    socket.on("stopRace", () => {
        if (isRunning) { 
        stopRaceTimer(ioInstance);
        //isRunning = false;
        ioInstance.emit("timer-update", {
          isLapRunning: false
        });    
        console.log("Race stopped — timer update emitted");
        } 
         });

    socket.on('stop-timer', () => {
          console.log("Received stop-timer event");
          stopRaceTimer(ioInstance);
          isRunning = false;
          ioInstance.emit("timer-update", { isRunning: false });
          console.log("Race timer stopped and update emitted");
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
 
  /*    socket.on("updateFlagMode", (mode) => {
      if (flagMode !== mode) {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      }
      });  */  
 
    socket.on('changeRaceMode', (mode) => {
      const result = updateRaceMode(mode);
      if (result.error) {
        ioInstance.emit('error', { message: result.error });
        return;
        }
      
      if (mode === "Finish") {
        console.log("Race has finished. Stopping all timers.");
        stopRaceTimer(ioInstance);
        stopLapTimer(ioInstance);

      const completedRace = getCurrentRace(); // get current race
      if (completedRace) {
       completedRace.status = 'completed'; // update status
       completedRace.endTime = new Date().toISOString(); // Add end time       
       saveRaceSessions(); 
        ioInstance.emit("raceCompleted", {
          message: "Race has been completed",
          raceId: completedRace.id, 
          sessionName: completedRace.sessionName,
          status: completedRace.status,
          endTime: completedRace.endTime,
          });
        } else {
          console.warn("No current race to mark as completed.");
        }
      ioInstance.emit("timer-update", {
        type: 'race', time: 0, isRunning: false });
      } 
    });  

    socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        saveRaceSessions(); 
        ioInstance.emit("currentRaceUpdated", currentRace);
      }); 
        
    socket.on('lapCompleted', (data) => {
        const { raceId, car, driver, lapTime } = data;
         if (!raceId) {
          console.error("Missing raceId in lapCompleted data:", data);
          return;
      }
      if (!isRunning ||!currentRace || currentRace.id !== Number(raceId) || currentRace.status !== 'active') {
          console.warn(`Race ${raceId} is not started yet. Ignoring lap.`);
          return;
        }
        const race = raceSessions.find((race) => race.id === raceId && race.status === "active");
        if (!race) {
          console.warn(`Race ${raceId} is not active. Ignoring lap.`);
          return;
        }        
        socket.on('lap-finished', () => {
        isLapRunning = false;
        ioInstance.emit('timer-update', { type: 'lap', isRunning: isLapRunning });
      }); 
      
      console.log("lapCompleted event received!", data);
      lapCompleted(ioInstance, raceId, car, driver, lapTime);
      stopLapTimer(ioInstance);
      console.log('Lap completed, stopping timer...');
      startLapTimer(ioInstance);
      }); 
    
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
    
     socket.on('start-timer', (raceDuration) => {
      console.log("start-timer event with duration:", raceDuration);
        startRaceTimer(ioInstance, raceDuration)
      });
      
    socket.on('start-lap-timer', () => {
        console.log('Lap timer started');
        startLapTimer(ioInstance);
        isLapRunning = true;
        ioInstance.emit('timer-update', { type: 'lap', isRunning: isLapRunning });
      });
      
    socket.on('transitionToNextRace', () => {
        console.log("SOCKET: transitionToNextRace triggered");
        const nextRace = transitionToNextRace(); // raceSessions.js
      if (!nextRace) {
          console.log("No next race available.");
          return;
      } 
       // ioInstance.emit('nextRaceActivated', nextRace);       
      });

    socket.on("requestLeaderboard", () => {
        console.log("Leaderboard requested...");
        const leaderboard = getLeaderboard();
        socket.emit("leaderboardFetched", leaderboard);
      });
      
    socket.on("resetLeaderboard", () => {
        console.log("Resetting leaderboard...");
        resetLeaderboard();
        ioInstance.emit("leaderboardUpdated", getLeaderboard());
      });

    socket.on("updateLeaderboard", (data) => {
        const { car, driver, lapTime } = data;
        console.log("Updating leaderboard with data:", data);
        updateLeaderboard(car, driver, lapTime);
        ioInstance.emit("leaderboardUpdated", getLeaderboard());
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