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
  setCurrentRace,
  markRaceAsCompleted,
  endRaceSession,
  updateFlagMode,
  updateSessionState,
  getSessionState,
  initializeRaceData,
  addLap,
  getStoredLeaderboard
} from '../models/raceSessions.js';

let ioInstance = null;
let raceData = [];
let flagMode = 'Danger'; // Default to Danger when no race is active
let currentRace = null;
let nextRace = null;
let isRaceFinished = false; // Track if race is in "Finish" mode
let isRaceSessionEnded = false; // Track if race session is ended (cars returned to pit)

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: {
      //origin: 'http://localhost:3000'|| process.env.REACT_APP_URL, 
      origin: ["http://localhost:3000", "*"],//process.env.NODE_ENV === 'production' ? process.env.APP_URL : 'http://localhost:3000',
      methods: ['GET', 'PUT', 'POST', 'DELETE'],
      credentials: true,
     },
    });    
    //console.log("Loaded races into WebSocket memory:", raceData);

    // Load all race data and session state from persistent storage
    const initialState = initializeRaceData();
    console.log('Loaded initial state from storage:', initialState);
    
    // Set all our variables from the loaded state
    raceData = initialState.races || [];
    currentRace = initialState.currentRace || null;
    nextRace = initialState.nextRace || null;
    flagMode = initialState.flagMode || 'Danger';
    isRaceFinished = initialState.isRaceFinished || false;
    isRaceSessionEnded = initialState.isRaceSessionEnded || false;
    
    console.log(`Loaded ${raceData.length} races and flag state: ${flagMode} from storage`);

    // Ensure race status and flag mode are consistent 
    if (currentRace && flagMode === 'Finish' && currentRace.status === 'active') {
      console.log("Detected inconsistent state: flagMode is Finish but race status is active. Fixing...");
      currentRace.status = 'finishing';
      currentRace.isRunning = false;
    }

    ioInstance.on("connection", (socket) => {
      console.log(`Socket connected🔌: ${socket.id}`);
      
      // Always reload data to ensure we have the latest
      raceData = getAllRaceSessions();
      
      // Properly update the currentRace object with fresh data if it exists
      if (currentRace) {
        const freshCurrentRace = raceData.find(race => Number(race.id) === Number(currentRace.id));
        
        if (freshCurrentRace) {
          console.log(`Updating current race (ID: ${currentRace.id}) with fresh data that has ${freshCurrentRace.cars?.reduce((total, car) => total + (car.laps?.length || 0), 0) || 0} total laps`);
          currentRace = freshCurrentRace;
        } else {
          console.log("Current race no longer exists in race data, clearing currentRace");
          currentRace = null;
        }
      }
      
      // Fix inconsistency before sending initial data
      if (currentRace && flagMode === 'Finish' && currentRace.status === 'active') {
        console.log("Fixing inconsistent state before sending to client");
        currentRace.status = 'finishing';
        currentRace.isRunning = false;
      }
      
      // Ensure flag mode is not null or undefined
      if (!flagMode && currentRace) {
        if (currentRace.status === 'finishing') {
          console.log("Current race is finishing, setting flag mode to Finish");
          flagMode = 'Finish';
        } else if (currentRace.status === 'active') {
          console.log("Current race is active, using race mode or default Safe");
          flagMode = currentRace.mode || 'Safe';
        }
      } else if (!flagMode) {
        console.log("No current race and no flag mode, defaulting to Danger");
        flagMode = 'Danger';
      }
      
      console.log("Sending initial data to client:", { 
        races: raceData.length, 
        flagMode, 
        currentRace: currentRace?.id,
        currentRaceStatus: currentRace?.status,
        isRaceFinished
      });
      
      // GLOBAL - EMITS: initialRaceData
      // Send race data to newly connected client to ensure synchronization
      socket.emit("initialRaceData", {
        races: raceData,
        flagMode,
        currentRace,
        nextRace,
        isRaceFinished,
        isRaceSessionEnded
      });

      // GLOBAL - LISTENERS: connect_error
      socket.on('connect_error', (err) => {
        console.error(`❌ Connection error Socket: ${err.message}`);
      });
      
      // GLOBAL - LISTENERS: requestRaces
      // Used by multiple interfaces to get the latest race data
      socket.on("requestRaces", () => {
        // Always refresh data from storage to ensure it's current
        raceData = getAllRaceSessions();
        console.log(`Sending ${raceData.length} races to client, currentRace:`, currentRace ? currentRace.id : 'none');
        
        // Properly update the currentRace object with fresh data
        if (currentRace) {
          // Find the fresh version of the current race in the reloaded data
          const freshCurrentRace = raceData.find(race => Number(race.id) === Number(currentRace.id));
          
          if (freshCurrentRace) {
            console.log(`Updating current race (ID: ${currentRace.id}) with fresh data that has ${freshCurrentRace.cars?.reduce((total, car) => total + (car.laps?.length || 0), 0) || 0} total laps`);
            currentRace = freshCurrentRace;
          } else {
            console.log("Current race no longer exists in race data, clearing currentRace");
            currentRace = null;
          }
        }
        
        // If there's no current race but races exist and none are active, set the first pending race as current
        if (!currentRace && raceData.length > 0 && !raceData.some(race => race.status === 'active')) {
          const nextPendingRace = raceData.find(race => race.status === 'pending');
          if (nextPendingRace) {
            console.log("Setting first pending race as current:", nextPendingRace.id);
            currentRace = nextPendingRace;
          }
        }
        
        // Ensure flag mode is not null or undefined
        if (!flagMode && currentRace) {
          if (currentRace.status === 'finishing') {
            console.log("Current race is finishing, setting flag mode to Finish");
            flagMode = 'Finish';
          } else if (currentRace.status === 'active') {
            console.log("Current race is active, using race mode or default Safe");
            flagMode = currentRace.mode || 'Safe';
          }
        } else if (!flagMode) {
          console.log("No current race and no flag mode, defaulting to Danger");
          flagMode = 'Danger';
        }
        
        console.log("Responding to requestRaces with data:", { 
          races: raceData.length, 
          flagMode, 
          currentRace: currentRace?.id,
          currentRaceStatus: currentRace?.status,
          currentRaceLaps: currentRace?.cars?.reduce((total, car) => total + (car.laps?.length || 0), 0) || 0
        });
        
        // GLOBAL - EMITS: initialRaceData
        socket.emit("initialRaceData", {
          races: raceData,
          flagMode,
          currentRace,
          nextRace,
          isRaceFinished,
          isRaceSessionEnded
        });
      });     

      // FRONT-DESK - LISTENERS: addRace
      // Handle creating new races
      socket.on("addRace", (newRace) => {
        console.log("Adding new race:", newRace);
        
        // Create new session using the model function
        const newSession = addRaceSession(newRace.sessionName);
        console.log("New race created with ID:", newSession.id);
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // FRONT-DESK - EMITS: raceAdded
        ioInstance.emit("raceAdded", newSession);
        
        // If there's no current race, automatically set this as the current race
        if (!currentRace) {
          console.log("No current race active. Setting new race as current race:", newSession.id);
          currentRace = newSession;
          // RACE-CONTROL - EMITS: currentRaceUpdated
          ioInstance.emit("currentRaceUpdated", currentRace);
        }
      }); 

      // FRONT-DESK - LISTENERS: deleteRace
      socket.on("deleteRace", ({ id }) => {
        // Delete the race session
        const result = deleteRaceSession(id);
        
        // Check for errors
        if (result && result.error) {
          socket.emit("errorMsg", result.error);
          return;
        }
        
        if (!result) {
          socket.emit("errorMsg", `Race ${id} not found`);
          return;
        }
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // FRONT-DESK - EMITS: raceDeleted
        ioInstance.emit("raceDeleted", { id });
      });

      // FRONT-DESK - LISTENERS: editRace
      socket.on("editRace", ({ id, updatedData }) => {
        // Edit the race session
        const updated = editRaceSession(id, updatedData);
        
        if (updated.error) {
          socket.emit("errorMsg", updated.error);
          return;
        }
        
        console.log("Race updated:", updated);
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // FRONT-DESK - EMITS: raceUpdated
        ioInstance.emit("raceUpdated", updated);
      });  
    
      // FRONT-DESK - LISTENERS: assignCars
      socket.on("assignCars", ({ raceId, assignments }) => {
        console.log("Assigning cars for race:", raceId, assignments);
        
        const updated = assignCarsToDrivers(raceId, assignments);
        
        if (updated.error) {
          socket.emit("errorMsg", updated.error);
          return;
        }
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // FRONT-DESK - EMITS: raceUpdated
        ioInstance.emit("raceUpdated", updated);
      });

      // RACE-CONTROL - LISTENERS: changeRaceMode
      socket.on("changeRaceMode", (mode) => {
        // If race is finished, it can't be changed to other modes
        if (isRaceFinished && mode !== 'Finish') {
          socket.emit("errorMsg", "Race is finished. Cannot change mode.");
          return;
        }
        
        // Don't update if mode is already set to avoid loops
        if (flagMode === mode) {
          console.log(`Race mode already set to ${mode}, ignoring duplicate request`);
          return;
        }
        
        console.log(`Changing race mode from ${flagMode} to ${mode}`);
        
        // Update and persist flag mode
        const updatedState = updateFlagMode(mode);
        flagMode = updatedState.flagMode;
        isRaceFinished = updatedState.isRaceFinished;
        
        // If changing to Finish mode, also stop timer
        if (mode === 'Finish') {
          // TIMER - EMITS: timer-stopped
          ioInstance.emit("timer-stopped");
        }
        
        // RACE-CONTROL & RACE-FLAG - EMITS: raceModeUpdate
        ioInstance.emit("raceModeUpdate", { mode });
        
        // If current race status changed due to flag mode, notify clients
        if (currentRace) {
          // RACE-CONTROL - EMITS: currentRaceUpdated
          ioInstance.emit("currentRaceUpdated", currentRace);
        }
      }); 

      // RACE-CONTROL - LISTENERS: updateCurrentRace
      socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        // RACE-CONTROL - EMITS: currentRaceUpdated
        ioInstance.emit("currentRaceUpdated", race);
      });

      // RACE-CONTROL - LISTENERS: activateNextRace
      socket.on("activateNextRace", (race) => {
        nextRace = race;
        // RACE-CONTROL & NEXT-RACE - EMITS: nextRaceActivated
        ioInstance.emit("nextRaceActivated", race);
      });
      
      // RACE-CONTROL - LISTENERS: startRace
      socket.on("startRace", () => {
        console.log("Attempting to start race. Checking currentRace...");
    
        if (!currentRace && raceData.length > 0) {
          currentRace = raceData[0];  // Set first race if none is active
          console.log("No current race was set. Defaulting to:", currentRace);
        }
        
        if (!currentRace) {
          console.error("Error: No race available to start!");
          socket.emit("errorMsg", "No race available to start");
          return;
        }
         
        // Set race status to active
        const updatedRace = setCurrentRace(currentRace.id);
        currentRace = updatedRace;
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // RACE-CONTROL - EMITS: currentRaceUpdated
        console.log("Race started, emitting currentRaceUpdated:", currentRace);
        ioInstance.emit("currentRaceUpdated", currentRace);
        
        // RACE-CONTROL - EMITS: raceStarted
        ioInstance.emit("raceStarted", { id: currentRace.id });
      });

      // RACE-CONTROL - LISTENERS: raceFinished
      // Handler for race completion (race finished, but session not ended)
      socket.on("raceFinished", () => {
        if (!currentRace) {
          console.log("ERROR: No active race to finish");
          socket.emit("errorMsg", "No active race to finish");
          return;
        }
        
        // Prevent duplicate events by checking race state
        if (isRaceFinished) {
          console.log("Race already finished, ignoring duplicate event");
          return;
        }
        
        console.log(`Marking race ${currentRace.id} as finished`);
        
        // Mark race as finished (but not session ended) using the model function
        const result = markRaceAsCompleted();
        
        if (result.error) {
          console.log("ERROR in markRaceAsCompleted:", result.error);
          socket.emit("errorMsg", result.error);
          return;
        }
        
        // Update and persist session state
        isRaceFinished = true;
        const updatedState = updateFlagMode('Finish'); // This will also save the state
        flagMode = updatedState.flagMode;
        
        console.log(`Race ${result.id} marked as finished, status:`, result.status);
        console.log("Current race after finishing:", currentRace?.id, currentRace?.status);
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // IMPORTANT: Order of events matters for client UI state
        // TIMER - EMITS: timer-stopped
        ioInstance.emit("timer-stopped");
        
        // RACE-CONTROL & RACE-FLAG - EMITS: raceModeUpdate
        ioInstance.emit("raceModeUpdate", { mode: 'Finish' });
        
        // RACE-CONTROL & LAP-LINE-TRACKER - EMITS: raceCompleted
        ioInstance.emit("raceCompleted", { status: "finishing", id: result.id });
        
        // RACE-CONTROL - EMITS: currentRaceUpdated
        if (currentRace) {
          console.log("Emitting currentRaceUpdated with status:", currentRace.status);
          ioInstance.emit("currentRaceUpdated", currentRace);
        }
      });
      
      // RACE-CONTROL - LISTENERS: endRaceSession
      // Handler for ending race session (cars returned to pit)
      socket.on("endRaceSession", () => {
        if (!isRaceFinished) {
          socket.emit("errorMsg", "Cannot end race session before race is finished");
          return;
        }
        
        if (!currentRace) {
          socket.emit("errorMsg", "No active race to end session for");
          return;
        }
        
        console.log("Ending race session for race:", currentRace.id);
        
        // End the race session completely using the model function
        const result = endRaceSession(currentRace.id);
        
        if (result.error) {
          socket.emit("errorMsg", result.error);
          return;
        }
        
        // Update session state in memory and in file with one call
        const updatedState = updateSessionState({
          isRaceSessionEnded: true,
          isRaceFinished: false,
          flagMode: 'Danger'
        });
        
        // Update local variables to match
        isRaceSessionEnded = updatedState.isRaceSessionEnded;
        isRaceFinished = updatedState.isRaceFinished;
        flagMode = updatedState.flagMode;
        
        // Find next pending race
        nextRace = getNextRace();
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // RACE-CONTROL - EMITS: raceSessionEnded
        ioInstance.emit("raceSessionEnded", { id: currentRace.id, status: 'ended' });
        // RACE-CONTROL & NEXT-RACE - EMITS: nextRaceActivated
        ioInstance.emit("nextRaceActivated", nextRace);
        // RACE-CONTROL & RACE-FLAG - EMITS: raceModeUpdate
        ioInstance.emit("raceModeUpdate", { mode: 'Danger' });
        
        // Clear the current race reference after notifying about the race session end
        currentRace = null;
      });

      // RACE-CONTROL - LISTENERS: transitionToNextRace
      // Handler for transitioning to next race
      socket.on("transitionToNextRace", () => {
        if (!nextRace) {
          const newNextRace = getNextRace();
          if (!newNextRace) {
            socket.emit("errorMsg", "No pending races available");
            return;
          }
          nextRace = newNextRace;
        }
        
        // Update current race
        currentRace = nextRace;
        
        // Reset race state
        isRaceFinished = false;
        isRaceSessionEnded = false;
        flagMode = 'Danger'; // Default to Danger mode when starting new race
        
        // Find the next race in queue
        nextRace = getNextRace();
        
        // Update local race data
        raceData = getAllRaceSessions();
        
        // RACE-CONTROL - EMITS: currentRaceUpdated, nextRaceActivated, raceModeUpdate
        ioInstance.emit("currentRaceUpdated", currentRace);
        ioInstance.emit("nextRaceActivated", nextRace);
        ioInstance.emit("raceModeUpdate", { mode: flagMode });
      });

      // LAP-LINE-TRACKER - LISTENERS: lapCompleted
      socket.on("lapCompleted", (lapData) => {
        if (isRaceFinished) {
          socket.emit("errorMsg", "Cannot record laps after race is finished");
          return;
        }
        
        console.log("Lap completed:", lapData);
        
        // Get the active race ID
        const activeRaceId = currentRace ? currentRace.id : null;
        if (!activeRaceId) {
          socket.emit("errorMsg", "No active race to record lap for");
          return;
        }
        
        // Add the lap to the race session
        const { car, driver } = lapData;
        // We don't pass lapTime - let the system calculate it from timestamps
        const result = addLap(activeRaceId, car, driver);
        
        if (result.error) {
          socket.emit("errorMsg", result.error);
          return;
        }
        
        // Don't emit if it's a duplicate
        if (result.isDuplicate) {
          console.log("Duplicate lap detected, not emitting update");
          return;
        }
        
        // Emit leaderboard update to all clients
        const leaderboard = getStoredLeaderboard(activeRaceId);
        
        console.log("Sending leaderboard update:", {
          lap: {
            car: Number(car),
            driver,
            raceId: Number(activeRaceId),
            lapTime: result.lapTime,
            lapCount: result.lapCount || 1,
            isWarmupLap: result.isWarmupLap || false,
            timestamp: result.timestamp
          },
          leaderboard: leaderboard
        });
        
        // Send both the new lap data and the complete leaderboard
        ioInstance.emit("leaderboardUpdate", {
          lap: {
            car: Number(car),
            driver,
            raceId: Number(activeRaceId),
            lapTime: result.lapTime,
            lapCount: result.lapCount || 1,
            isWarmupLap: result.isWarmupLap || false,
            timestamp: result.timestamp
          },
          leaderboard: leaderboard
        });
        
        // For backwards compatibility, also emit with the alternative event name
        ioInstance.emit("leaderboardUpdated", leaderboard);
      });

      // LAP-LINE-TRACKER - LISTENERS: requestLeaderboard
      // Handler for requesting leaderboard data for a specific race
      socket.on("requestLeaderboard", (data) => {
        try {
          console.log("Leaderboard data requested for race:", data);
          
          let raceId = data.raceId;
          
          // If no race ID provided, use the current race
          if (!raceId && currentRace) {
            raceId = currentRace.id;
          }
          
          // If still no race ID, send an error
          if (!raceId) {
            socket.emit("errorMsg", "No race ID provided and no current race available");
            return;
          }
          
          // Convert to number to ensure consistent comparison
          raceId = Number(raceId);
          
          // Always reload race data to get the latest
          raceData = getAllRaceSessions();
          
          // If this is the current race, update currentRace reference too
          if (currentRace && Number(currentRace.id) === raceId) {
            const freshCurrentRace = raceData.find(race => Number(race.id) === raceId);
            if (freshCurrentRace) {
              console.log(`Updating current race with fresh data for leaderboard (${freshCurrentRace.cars?.reduce((total, car) => total + (car.laps?.length || 0), 0) || 0} total laps)`);
              currentRace = freshCurrentRace;
            }
          }
          
          const leaderboard = getStoredLeaderboard(raceId);
          console.log(`Sending leaderboard data for race ${raceId} (${leaderboard.length} entries)`);
          
          // Send the leaderboard data only to the requesting client (not broadcast)
          socket.emit("leaderboardUpdate", {
            leaderboard: leaderboard,
            // Include metadata to help client identify this response
            metadata: {
              raceId: raceId,
              timestamp: Date.now(),
              responseType: "requestedData"
            }
          });
        } catch (error) {
          console.error("Error handling leaderboard request:", error);
          socket.emit("errorMsg", "Internal server error processing leaderboard request");
        }
      });

      // TIMER - LISTENERS: start-timer, stop-timer, start-lap-timer, stop-lap-timer
      socket.on("start-timer", (duration) => {
        // TIMER - EMITS: timer-update
        ioInstance.emit("timer-update", { duration });
      });
      
      socket.on("stop-timer", () => {
        console.log("Stop timer request received");
        // TIMER - EMITS: timer-stopped
        ioInstance.emit("timer-stopped");
      });
      
      socket.on("start-lap-timer", () => {
        // TIMER - EMITS: lap-timer-started
        ioInstance.emit("lap-timer-started");
      });
      
      socket.on("stop-lap-timer", () => {
        // TIMER - EMITS: lap-timer-stopped
        ioInstance.emit("lap-timer-stopped");
      });

      // RACE-CONTROL - LISTENERS: activateRace
      socket.on("activateRace", (data) => {
        console.log("Activating race with status:", data.status);
        
        if (!currentRace) {
          // Get the next race if current is not set
          const nextRaceData = getNextRace();
          if (nextRaceData && !nextRaceData.error) {
            currentRace = nextRaceData;
          } else {
            socket.emit("errorMsg", "No race available to activate");
            return;
          }
        }
        
        // Set the race status to active in the model
        if (currentRace && currentRace.id) {
          const updatedRace = setCurrentRace(currentRace.id);
          if (updatedRace.error) {
            socket.emit("errorMsg", updatedRace.error);
            return;
          }
          
          // Update our local reference
          currentRace = updatedRace;
          
          // Signal that the race is no longer finished (new race)
          isRaceFinished = false;
          isRaceSessionEnded = false;
          
          // RACE-CONTROL - EMITS: currentRaceUpdated
          console.log("Race activated, emitting currentRaceUpdated:", currentRace);
          ioInstance.emit("currentRaceUpdated", currentRace);
        }
      });

      // GLOBAL - LISTENERS: disconnect
      socket.on("disconnect", () => {
        console.log(`WebSocket disconnected: ${socket.id}`);
      });
    });
    console.log("WebSocket instance created");
    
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

// Helper broadcast functions for external use
export function broadcastRaceUpdate(race) {
  if (ioInstance) {
    // FRONT-DESK - EMITS: raceUpdated
    ioInstance.emit("raceUpdated", race);
  }
}

export function broadcastRaceAdded(race) {
  if (ioInstance) {
    // FRONT-DESK - EMITS: raceAdded
    ioInstance.emit("raceAdded", race);
  }
}

export function broadcastRaceDeleted(id) {
  if (ioInstance) {
    // FRONT-DESK - EMITS: raceDeleted
    ioInstance.emit("raceDeleted", { id });
  }
}