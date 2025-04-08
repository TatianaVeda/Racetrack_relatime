//backend/src/sockets/socketServer.js

import http from 'http';
import { Server } from 'socket.io';

import { 
  addRaceSession, 
  getAllRaceSessions,
  assignCarsToDrivers,
  deleteRaceSession,
  editRaceSession,
  getNextRace,
  markRaceAsCompleted,
  setCurrentRace,
  getCurrentRace,
  updateRaceMode,
  saveRaceSessions,
  startRace,
  transitionToNextRace,
  raceSessions,
  getRaceSessions,
  setSocket as setRaceSessionsSocketInstance
} from '../models/raceSessions.js';

import { lapCompleted } from './raceControl.js';
import { 
  startRaceTimer, 
  startLapTimer, 
  stopLapTimer, 
  stopRaceTimer,
  setSocketInstance as setTimerSocketInstance
} from '../utils/timer.js';
import { getLeaderboard, setSocket as setLeaderboardSocketInstance } from '../models/leaderboard.js';
import { 
  addLap,
  getLapsForRace,
  resetLapsForRace,
  setSocketInstance as setLapLineTrackerSocketInstance
} from '../models/lapLineTracker.js';
import { subscribe, publish, EVENT_TYPES } from '../utils/eventEmitter.js';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;
let raceSessionsLocal = [];
// Use a proper function to check race status instead of direct variable
function isRaceRunning() {
  return currentRace && currentRace.status === "active";
}
let isRunning = false; // Will be updated when race starts/stops

// Loading state on server start
//loadRaceSessions();
getRaceSessions(true); // Force reload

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
        origin: ["http://localhost:3000", "*"],
        methods: ['GET', 'HEAD','PUT', 'POST', 'DELETE'],
        allowedHeaders: ['Content-Type', 'x-access-key', 'Authorization'],
        credentials: true,
      },
    });    
    
    // Make the socket instance available to different modules
    setRaceSessionsSocketInstance(ioInstance);
    setLeaderboardSocketInstance(ioInstance);
    setLapLineTrackerSocketInstance(ioInstance);
    setTimerSocketInstance(ioInstance);
    
    // Initialize state
    raceSessionsLocal = getAllRaceSessions();
    currentRace = getCurrentRace();
    isRunning = currentRace && currentRace.status === "active";
    
    console.log("Loaded races into WebSocket memory:", JSON.stringify(raceSessionsLocal, null, 2));

    // Set up event subscriptions
    setupEventSubscriptions(ioInstance);
    
    // Initialize socket connection handling
    ioInstance.on('connection', socket => {
      console.log('Client connected:', socket.id);
      
      // Initialize handlers for this socket connection
      initSocketHandlers(socket);
      
      // When a client requests race sessions, send them
      socket.on('requestRaces', () => {
        console.log('Client requested races data');
        try {
          // Load fresh data to ensure we have the latest state
          const loadedRaces = getRaceSessions(true); // Force reload
          
          // Check if we have a current race with 'Finish' mode
          const current = getCurrentRace();
          if (current && current.mode === 'Finish') {
            console.log('Current race is in Finish mode, marking as completed for new client');
            // Mark it as completed to avoid confusion
            const completedRace = markRaceAsCompleted();
            
            // Get the next race after completing the current one
            const next = getNextRace();
            
            socket.emit('initialRaceData', {
              races: loadedRaces,
              currentRace: null, // Send null for current race since we completed it
              nextRace: next,
              flagMode: 'Finish' // Keep flag mode for UI state
            });
          } else {
            // Normal state, send current race and next race
            const next = getNextRace();
            
            socket.emit('initialRaceData', {
              races: loadedRaces,
              currentRace: current,
              nextRace: next,
              flagMode: current ? current.mode : null
            });
          }
          
          console.log('Sent initial races data to client:', { 
            racesCount: loadedRaces.length,
            currentRaceId: current?.id,
            nextRaceId: getNextRace()?.id 
          });
        } catch (error) {
          console.error('Error sending race data to client:', error);
          socket.emit('error', { message: 'Failed to fetch race data' });
        }
      });
      
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });
  }
  return ioInstance;
}

// Set up event subscriptions to bridge events to socket emissions
function setupEventSubscriptions(io) {
  // Leaderboard events
  subscribe(EVENT_TYPES.LEADERBOARD_UPDATED, (data) => {
    io.emit('leaderboardFetched', data);
  });
  
  // Lap events
  subscribe(EVENT_TYPES.LAP_ADDED, (data) => {
    io.emit('lapAdded', data);
  });
  
  // Race events
  subscribe(EVENT_TYPES.RACE_CREATED, (data) => {
    io.emit('raceAdded', data);
  });
  
  subscribe(EVENT_TYPES.RACE_SELECTED, (data) => {
    io.emit('currentRaceUpdated', data);
  });
  
  subscribe(EVENT_TYPES.RACE_STATUS_CHANGED, (data) => {
    if (data.status === 'active') {
      io.emit('raceStarted', { 
        status: 'active', 
        raceId: data.id,
        message: "Race has started!"
      });
    } else if (data.status === 'completed') {
      io.emit('raceCompleted', { 
        status: 'completed',
        raceId: data.id,
        endTime: data.endTime || new Date().toISOString(),
        message: "Race has completed!" 
      });
    }
    io.emit('currentRaceUpdated', data);
  });
  
  // Timer events
  subscribe(EVENT_TYPES.TIMER_UPDATED, (data) => {
    io.emit('timer-update', data);
  });
  
  // Flag events
  subscribe(EVENT_TYPES.FLAG_CHANGED, (data) => {
    io.emit('flagChanged', data);
  });
}

const initSocketHandlers = (socket) => {
  // Race modes
  socket.on('changeRaceMode', (mode) => {
    try {
      console.log(`Received request to change race mode to: ${mode}`);
      updateRaceMode(mode);
      socket.emit('raceModeUpdate', { mode });
    } catch (error) {
      socket.emit('error', { message: error.message || 'Failed to update race mode' });
      console.error('Error updating race mode:', error);
    }
  });

  // Race sessions
  socket.on('fetchRaceSessions', () => {
    try {
      socket.emit('raceSessionsFetched', getAllRaceSessions());
    } catch (error) {
      socket.emit('error', { message: 'Failed to fetch race sessions' });
      console.error('Error fetching race sessions:', error);
    }
  });

  // Add Race session
  socket.on('addRace', (data) => {
    try {
      console.log('Received addRace event:', data);
      if (!data || !data.sessionName) {
        socket.emit('error', { message: 'Invalid race data: Missing session name' });
        return;
      }
      
      // Check for existing race with same name to prevent duplicates
      const existingRaces = getAllRaceSessions();
      const normalizedName = data.sessionName.trim().toLowerCase();
      const existingRace = existingRaces.find(race => 
        race.sessionName && race.sessionName.trim().toLowerCase() === normalizedName
      );
      
      if (existingRace) {
        console.log(`Race with name "${data.sessionName}" already exists (ID: ${existingRace.id})`);
        socket.emit('error', { message: `Race with name "${data.sessionName}" already exists` });
        return;
      }
      
      const newRace = addRaceSession(data.sessionName);
      
      if (newRace.error) {
        socket.emit('error', { message: newRace.error });
        return;
      }
      
      console.log('Race added successfully:', newRace);
      
      // Set this as the next race if there's no current active race
      const currentRace = getCurrentRace();
      if (!currentRace || currentRace.status === 'completed') {
        nextRace = newRace;
        console.log(`Setting new race as next race: ${newRace.id}`);
      }
      
      // Emit to all clients
      socket.emit('raceAdded', newRace);
      socket.broadcast.emit('raceAdded', newRace);
      
      // Also refresh the race list for all clients with updated next race info
      const allRaces = getAllRaceSessions();
      socket.emit('initialRaceData', {
        races: allRaces,
        currentRace: getCurrentRace(),
        nextRace: nextRace,
        flagMode: getCurrentRace()?.mode || null
      });
      socket.broadcast.emit('initialRaceData', {
        races: allRaces,
        currentRace: getCurrentRace(),
        nextRace: nextRace,
        flagMode: getCurrentRace()?.mode || null
      });
    } catch (error) {
      console.error('Error adding race:', error);
      socket.emit('error', { message: 'Failed to add race: ' + error.message });
    }
  });

  // Delete Race
  socket.on('deleteRace', (data) => {
    try {
      console.log('Received deleteRace event:', data);
      if (!data || !data.id) {
        socket.emit('error', { message: 'Invalid request: Missing race ID' });
        return;
      }
      
      const deleted = deleteRaceSession(data.id);
      
      if (!deleted) {
        socket.emit('error', { message: `Race with ID ${data.id} not found` });
        return;
      }
      
      console.log('Race deleted successfully:', deleted);
      
      // Emit to all clients
      socket.emit('raceDeleted', { id: deleted.id });
      socket.broadcast.emit('raceDeleted', { id: deleted.id });
      
      // Also refresh the race list for all clients
      const allRaces = getAllRaceSessions();
      socket.emit('raceSessionsFetched', allRaces);
      socket.broadcast.emit('raceSessionsFetched', allRaces);
    } catch (error) {
      console.error('Error deleting race:', error);
      socket.emit('error', { message: 'Failed to delete race: ' + error.message });
    }
  });
  
  // Assign Cars to Drivers
  socket.on('assignCars', (data) => {
    try {
      console.log('Received assignCars event:', data);
      if (!data || !data.raceId || !data.assignments) {
        socket.emit('error', { message: 'Invalid request: Missing race ID or assignments' });
        return;
      }
      
      const result = assignCarsToDrivers(data.raceId, data.assignments);
      
      if (!result) {
        socket.emit('error', { message: `Failed to assign cars for race ${data.raceId}` });
        return;
      }
      
      console.log('Cars assigned successfully to race:', data.raceId);
      
      // Emit to all clients
      socket.emit('carsAssigned', { raceId: data.raceId, race: result });
      socket.broadcast.emit('carsAssigned', { raceId: data.raceId, race: result });
      
      // Also refresh the race list for all clients
      const allRaces = getAllRaceSessions();
      socket.emit('raceSessionsFetched', allRaces);
      socket.broadcast.emit('raceSessionsFetched', allRaces);
    } catch (error) {
      console.error('Error assigning cars:', error);
      socket.emit('error', { message: 'Failed to assign cars: ' + error.message });
    }
  });

  // Edit Race
  socket.on('editRace', (data) => {
    try {
      console.log('Received editRace event:', data);
      if (!data || !data.id) {
        socket.emit('error', { message: 'Invalid request: Missing race ID' });
        return;
      }
      
      const updated = editRaceSession(data.id, data.updatedData);
      
      if (updated.error) {
        socket.emit('error', { message: updated.error });
        return;
      }
      
      console.log('Race edited successfully:', updated);
      
      // Emit to all clients
      socket.emit('raceUpdated', { raceId: data.id, race: updated });
      socket.broadcast.emit('raceUpdated', { raceId: data.id, race: updated });
      
      // Also refresh the race list for all clients
      const allRaces = getAllRaceSessions();
      socket.emit('raceSessionsFetched', allRaces);
      socket.broadcast.emit('raceSessionsFetched', allRaces);
    } catch (error) {
      console.error('Error editing race:', error);
      socket.emit('error', { message: 'Failed to edit race: ' + error.message });
    }
  });

  // Leaderboard
  socket.on('fetchLeaderboard', () => {
    try {
      console.log('Fetching leaderboard data');
      const leaderboardData = getLeaderboard();
      console.log('Leaderboard data fetched:', leaderboardData ? 'success' : 'empty');
      socket.emit('leaderboardFetched', leaderboardData || []);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      socket.emit('error', { message: 'Failed to fetch leaderboard data: ' + error.message });
    }
  });

  // Lap completion
  socket.on('lapCompleted', (data) => {
    try {
      console.log('Lap completed data received:', data);
      addLap(data.raceId, data.car, data.driver, data.timestamp);
    } catch (error) {
      socket.emit('error', { message: 'Failed to record lap' });
      console.error('Error recording lap:', error);
    }
  });

  // Timer events
  socket.on('start-timer', (duration) => {
    try {
      console.log(`Starting timer for ${duration} seconds`);
      startRaceTimer(duration);
    } catch (error) {
      socket.emit('error', { message: 'Failed to start timer' });
      console.error('Error starting timer:', error);
    }
  });

  socket.on('stop-timer', () => {
    try {
      console.log('Stopping timer');
      stopRaceTimer();
    } catch (error) {
      socket.emit('error', { message: 'Failed to stop timer' });
      console.error('Error stopping timer:', error);
    }
  });

  socket.on('start-lap-timer', () => {
    try {
      console.log('Starting lap timer');
      startLapTimer();
    } catch (error) {
      socket.emit('error', { message: 'Failed to start lap timer' });
      console.error('Error starting lap timer:', error);
    }
  });

  socket.on('stop-lap-timer', () => {
    try {
      console.log('Stopping lap timer');
      stopLapTimer();
    } catch (error) {
      socket.emit('error', { message: 'Failed to stop lap timer' });
      console.error('Error stopping lap timer:', error);
    }
  });

  // Start race
  socket.on('startRace', () => {
    try {
      console.log('Received startRace event');
      const currentRace = getCurrentRace();
      
      if (!currentRace) {
        console.error('No current race to start!');
        socket.emit('error', { message: 'No current race to start!' });
        return;
      }
      
      console.log('Starting race:', currentRace.id);
      
      // Call the dedicated startRace function
      const result = startRace(currentRace.id);
      
      if (result && result.error) {
        console.error('Error starting race:', result.error);
        socket.emit('error', { message: result.error });
        return;
      }
      
      // A successful race start will already have emitted all the necessary events 
      // in the startRace function, so no need to duplicate them here
      console.log('Race started successfully via socket handler');
    } catch (error) {
      socket.emit('error', { message: 'Failed to start race: ' + error.message });
      console.error('Error starting race:', error);
    }
  });

  // Mark race as completed
  socket.on('markRaceCompleted', (data) => {
    try {
      console.log('Marking race as completed', data);
      markRaceAsCompleted();
      const current = getCurrentRace();
      socket.emit('currentRaceUpdated', current);
      socket.broadcast.emit('currentRaceUpdated', current);
    } catch (error) {
      socket.emit('error', { message: 'Failed to complete race' });
      console.error('Error completing race:', error);
    }
  });

  // Transition to next race
  socket.on('transitionToNextRace', () => {
    try {
      console.log('Transitioning to next race');
      
      // First complete any active race
      if (currentRace && currentRace.status === 'active') {
        console.log('Current race is still active, marking as completed first');
        markRaceAsCompleted();
      }
      
      // Now transition to the next race
      const transitionedRace = transitionToNextRace();
      
      if (!transitionedRace) {
        console.error('Failed to transition to next race - no pending races available');
        socket.emit('error', { message: 'No races available to start' });
        return;
      }
      
      console.log('Successfully transitioned to race:', transitionedRace.id);
      
      // Update all clients with the current race info
      socket.emit('currentRaceUpdated', transitionedRace);
      socket.broadcast.emit('currentRaceUpdated', transitionedRace);
      
      // Also emit initialRaceData to ensure all state is in sync
      const allRaces = getAllRaceSessions();
      const updatedNextRace = getNextRace();
      
      socket.emit('initialRaceData', {
        races: allRaces,
        currentRace: transitionedRace,
        nextRace: updatedNextRace,
        flagMode: transitionedRace.mode || 'Safe'
      });
      
      socket.broadcast.emit('initialRaceData', {
        races: allRaces,
        currentRace: transitionedRace,
        nextRace: updatedNextRace,
        flagMode: transitionedRace.mode || 'Safe'
      });
      
    } catch (error) {
      socket.emit('error', { message: 'Failed to transition to next race: ' + error.message });
      console.error('Error transitioning to next race:', error);
    }
  });
};

export function getSocketInstance() {
  if (!ioInstance) {
    console.error("WebSocket instance is not initialized.");
    return null;
  }
  console.log("WebSocket instance is available.");
  return ioInstance;
};