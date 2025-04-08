//backend/src/models/raceSessions.js
/*manage race session data,
adding, editing, deleting, retrieving sessions */

import fs from 'fs'; 
import { fileURLToPath } from 'url';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { emitter, EVENT_TYPES, publish } from '../utils/eventEmitter.js';
import logger from '../utils/logger.js';
import { resetLapsForRace } from '../models/lapLineTracker.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename); 
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

// Instead of direct import, use dependency injection for socket
let socket = null;

export let raceSessions = []; // Array to store race sessions
export let currentRace = null;
export let nextRace = null;
export let flagMode = null;

// Set the socket instance after it's initialized elsewhere
function setSocket(socketInstance) {
  socket = socketInstance;
  console.log("Socket instance set in raceSessions module");
  return socket;
}

function emitEvent(eventName, data) {
  if (socket) {
    socket.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`, data);
  } else {
    console.error("socket is null! Event not emitted.");
  } 
}

/* setTimeout(() => {
  emitEvent('nextRaceUpdate', { message: "Test event triggered manually" });
}, 5000);
 */

// Create a simple cache mechanism to prevent excessive file I/O
let lastLoadTime = 0;
const CACHE_TTL = 2000; // 2 seconds

// Central function to get race sessions with caching
function getRaceSessions(forceReload = false) {
  const now = Date.now();
  
  // If cache is valid and no force reload requested, return cached sessions
  if (!forceReload && now - lastLoadTime < CACHE_TTL && raceSessions.length > 0) {
    return raceSessions;
  }
  
  // Otherwise load from file
  try {
    if (!fs.existsSync(raceSessionsFile)) {
      console.warn('raceSessions.json not found, returning empty array.');
      raceSessions = [];
      return raceSessions;
    }    
    
    const data = fs.readFileSync(raceSessionsFile, 'utf-8');
    const state = JSON.parse(data);
    raceSessions = state.raceSessions || [];
    currentRace = state.currentRace || null;
    nextRace = state.nextRace || null;
    flagMode = state.flagMode || null;
    
    lastLoadTime = now;
    
    console.log('RaceSessions loaded successfully.');
    return raceSessions;
  } catch (err) {
    console.error('Error parsing raceSessions.json:', err.message);
    return raceSessions;
  }
}

function loadRaceSessions() {
  try {
    // Force reload to get fresh data
    const sessions = getRaceSessions(true);
    
    // Clean up any races that might be in an inconsistent state
    const hasInconsistentRaces = sessions.some(race => 
      race.status === 'active' && race.mode === 'Finish'
    );
    
    if (hasInconsistentRaces) {
      console.log("Found races in inconsistent state (active with Finish mode), fixing...");
      
      // Fix any races that are active but in Finish mode
      sessions.forEach(race => {
        if (race.status === 'active' && race.mode === 'Finish') {
          console.log(`Auto-completing race ${race.id} (${race.sessionName}) that was in Finish mode`);
          race.status = 'completed';
          race.endTime = race.endTime || new Date().toISOString();
        }
      });
      
      // Save the fixed state
      saveRaceSessions();
      
      // Also make sure currentRace is properly set
      if (currentRace && currentRace.mode === 'Finish') {
        currentRace = null;
      }
    }
    
    // Find a proper next race
    nextRace = sessions.find(race => race.status === 'pending');
    if (nextRace) {
      console.log(`Setting next race: ${nextRace.id} (${nextRace.sessionName})`);
    }
    
    return sessions;
  } catch (err) {
    console.error('Error loading race sessions:', err);
    return [];
  }
}

function saveRaceSessions() {
  try {
    const state = {
      raceSessions,
      currentRace,
      nextRace,
      flagMode,
    };
    fs.writeFileSync(raceSessionsFile, JSON.stringify(state, null, 2));
    console.log('RaceSessions saved successfully.');
  } catch (err) {
    console.error('Error saving raceSessions.json:', err.message);
  }
}
//raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); 
function getAllRaceSessions() {
  return getRaceSessions();
}

function addRaceSession(sessionName) {
  if (typeof sessionName !== 'string') {
    console.error('Invalid sessionName provided:', sessionName);
    return { error: 'Invalid session name.' };
  }
  const sessions = getRaceSessions();  
  const maxId = sessions.reduce((max, session) => Math.max(max, session.id), 0);
  const newId = maxId + 1;

  const newSession = { // create a new session object
    id: newId, // generate a unique ID
    sessionName,
    cars: [],
    status: 'pending',
  };

  raceSessions.push(newSession); // add the new session to the array
  emitEvent("raceAdded", newSession);
  saveRaceSessions();
  return newSession;
}  

function deleteRaceSession(raceId) {
  const sessions = getRaceSessions();
  const index = sessions.findIndex((session) => session.id === Number(raceId)); // find the index of the session
  if (index === -1) return null; // if the session is not found

  const [deleted] = sessions.splice(index, 1);
  saveRaceSessions();

  emitEvent('raceDeleted', { id: deleted.id });  
  return deleted;
}

function editRaceSession(raceId, updated) {
  const sessions = getRaceSessions(); // reload race sessions from file
  const session = sessions.find((session) => session.id === Number(raceId)); // find the session by ID
  if (!session) return  { error: `Race session ${raceId} not found` };

  if (['active', 'completed'].includes(session.status)) { // prevent edits for active or completed sessions
    return { error: `Race session ${raceId} cannot be edited as it is ${session.status}.` };
    }
  const { sessionName, status } = updated;

  if (typeof sessionName === 'string' && !sessionName.trim()) {
    session.sessionName = `Race ${Date.now()}`;
   } else if (typeof sessionName === 'string') {
      session.sessionName = sessionName;
   }
  
  if (typeof status === 'string') {
    session.status = status;
    } 
  //another option instead of Object.assign
   Object.assign(session, updated); //merge updates into the session
   saveRaceSessions();
   emitEvent('raceUpdated', session);
   return session;
  }

// add/edit cars to race (bulk-assign)
function assignCarsToDrivers(raceId, assignments) {
  const sessions = getRaceSessions();
  const session = sessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', sessions.map((s) => s.id));
    return { error: `Race ${raceId} not found.` };
  }
  if (!session.cars) {session.cars = [];}
   
  for (const { carNumber, driver } of assignments) { 
    if (session.cars.length >= 8) {
      console.warn(`Cannot add more cars to race ${raceId}. Max limit reached.`);
      return { error: 'Cannot add more than 8 cars.' };
    }
    if (!carNumber || !driver) {
      console.warn('Skipping invalid assignment: missing carNumber', { carNumber, driver });
      return;
    }
    if (session.cars.some(c => c.number === carNumber)) {
      console.warn(`Car #${carNumber} already exists in race ${raceId}.`);
      continue;
    }
    if (session.cars.some(c => c.driver === driver)) {
        console.warn(`Driver ${driver} is already assignedto another car in race ${raceId}.`);
      return { error: `Driver ${driver} is already assigned to another car.` };
      }
    //adding car to the session
    session.cars.push({ number: carNumber, driver });
    }
  
  saveRaceSessions(); 
  console.log('Updated race session:', JSON.stringify(session, null, 2));
  emitEvent('raceUpdated', session);
  return session;
 }
function setCurrentRace(raceId, mode = 'Safe') {
  const session = getRaceSessions().find((race) => Number(race.id) === Number(raceId));
  if (!session) {
    console.error(`Race with ID ${raceId} not found.`);
    return null;
  }
  console.log('Setting current race:', raceId, 'Initial Status:', session.status);
  
  // Ensure we're not trying to set a completed race as current
  if (session.status === 'completed') {
    console.error(`Cannot set completed race ${raceId} as current race.`);
    return null;
  }
  
  // Update the race in the sessions array
  const raceIndex = getRaceSessions().findIndex(r => r.id === Number(raceId));
  if (raceIndex !== -1) {
    // Don't change status yet - that happens when race is started
    getRaceSessions()[raceIndex].status = 'pending';
    getRaceSessions()[raceIndex].mode = mode;
  }
  
  // Set as current race with pending status
  currentRace = { 
    ...session, 
    status: 'pending',
    mode
  };
  
  // Save state to file
  saveRaceSessions(); 
  
  // Publish via event emitter
  publish(EVENT_TYPES.RACE_SELECTED, currentRace);
  publish(EVENT_TYPES.RACE_STATUS_CHANGED, {
    ...currentRace,
    status: 'pending'
  });
  
  // Emit directly to sockets
  emitEvent('currentRaceUpdated', currentRace);
  
  console.log('Current race set and emitted:', currentRace);
  return currentRace;
}

 function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; // valid race modes
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' }; // if the mode is not valid

  // Get race from sessions to check its current status
  const race = getRaceSessions().find(r => r.id === currentRace.id);
  if (!race || race.status === 'completed') {
    return { error: 'Cannot change mode of a completed race.' };
  }

  currentRace.mode = mode; 
  
  // Update the race in raceSessions array too
  const raceIndex = getRaceSessions().findIndex(r => r.id === currentRace.id);
  if (raceIndex !== -1) {
    getRaceSessions()[raceIndex].mode = mode;
  }
  
  saveRaceSessions();
  emitEvent('raceModeUpdate', { mode }); // emit the event to all connected clients
  
  console.log(`Race mode updated to ${mode} for race ${currentRace.id}`);
  
  // If the mode is set to Finish, automatically mark the race as completed
  if (mode === 'Finish') {
    console.log('Race mode is Finish - automatically marking as completed');
    setTimeout(() => markRaceAsCompleted(), 500); // Give a small delay to ensure clients receive the mode update first
  }
  
  return currentRace; 
 }

 function getCurrentRace() {
  // Don't force a reload every time this function is called
  const sessions = getRaceSessions(false);
  
  // If we already have a currentRace, make sure it's still valid
  if (currentRace) {
    // Find the race in sessions to verify its current state
    const race = sessions.find(r => r.id === currentRace.id);
    
    // If the race exists and is still active, update the currentRace object
    if (race && race.status === 'active') {
      // Don't log this every time to reduce noise
      // console.log("Verified current active race:", currentRace.id);
      return currentRace;
    } else if (race && race.status === 'completed') {
      // Race is already completed, we should clear currentRace
      // console.log("Current race is completed, clearing currentRace");
      currentRace = null;
    }
  }
  
  // If we don't have a valid currentRace, try to find one
  if (!currentRace) {
    // First try to find an active race
    const activeRace = sessions.find(race => race.status === "active");
    if (activeRace) {
      currentRace = { ...activeRace };
      // Only log this once when a race is set for the first time
      console.log("Found active race, setting as currentRace:", activeRace.id);
      return currentRace;
    }
    
    // If no active race, don't automatically set a pending race
    // This should be done explicitly via setCurrentRace
    // console.log("No active race found, currentRace is null");
  }
  
  return currentRace || null;
}  

function markRaceAsCompleted() {
  if (!currentRace) return { error: "No current race to mark as completed." }; 
  console.log('Marking race as completed:', currentRace.id);
  
  const raceIndex = getRaceSessions().findIndex(r => r.id === currentRace.id);
  if (raceIndex === -1) {
    console.error(`Race with ID ${currentRace.id} not found in sessions.`);
    return { error: 'Race not found in sessions.' };
  }
  
  // Store race ID before modifications
  const raceId = currentRace.id;
  const sessionName = currentRace.sessionName;
  
  // Update the race in sessions
  getRaceSessions()[raceIndex].isRunning = false; 
  getRaceSessions()[raceIndex].endTime = new Date().toISOString(); 
  getRaceSessions()[raceIndex].status = 'completed';
  getRaceSessions()[raceIndex].mode = 'Finish'; // Set mode to Finish
  
  // Store the completed race before clearing currentRace
  const completedRace = { ...getRaceSessions()[raceIndex] };
  
  // Clear current race
  currentRace = null;
  
  saveRaceSessions(); // Save the updated state
  
  // Publish events
  publish(EVENT_TYPES.RACE_STATUS_CHANGED, {
    ...completedRace,
    status: 'completed'
  });
  
  // Emit direct socket events for backwards compatibility
  emitEvent('raceCompleted', {
    message: "Race has been completed",
    raceId: completedRace.id,
    id: completedRace.id, // Include both ID formats for compatibility
    sessionName: completedRace.sessionName,
    status: completedRace.status,
    endTime: completedRace.endTime,
  });
  
  emitEvent('currentRaceUpdated', null);
  emitEvent('raceModeUpdate', { mode: 'Finish' }); // Ensure UI updates
  
  console.log("Race marked as completed:", completedRace);
  
  // Find next race
  const nextRace = getNextRace();
  if (nextRace) {
    console.log("Found next race:", nextRace.id);
    emitEvent('nextRaceActivated', nextRace);
  }
  
  return completedRace; 
}
  
// Get the next race that's pending (for upcoming races list)
function getNextRace() {
  const sessions = getRaceSessions();
  
  if (!sessions || sessions.length === 0) {
    console.log('No sessions found, cannot determine next race');
    return null;
  }
  
  // If nextRace is already set and still valid (pending), use it
  if (nextRace) {
    const race = sessions.find(r => r.id === nextRace.id);
    if (race && race.status === 'pending') {
      console.log(`Using previously set next race: ${nextRace.id}`);
      // Update our copy if needed
      nextRace = race;
      return nextRace;
    }
  }
  
  // Find the first pending race
  const pendingRaces = sessions.filter(race => race.status === 'pending');
  if (!pendingRaces.length) {
    console.log('No pending races available to be set as next');
    nextRace = null;
    return null;
  }
  
  // Pick the first one as the next race
  nextRace = pendingRaces[0];
  console.log(`Auto-selected next race: ${nextRace.id} (${nextRace.sessionName})`);
  
  // Emit through socket if available
  if (socket) {
    socket.emit('nextRaceUpdated', nextRace);
  }
  
  return nextRace;
} 
  
function transitionToNextRace() {
  console.log("Transitioning to next race");
  
  // First check if there's an active race and mark it as completed
  if (currentRace && currentRace.status === 'active') {
    console.log(`Current race ${currentRace.id} is still active, marking as completed`);
    markRaceAsCompleted();
  }
  
  // Get the next race
  const next = getNextRace();
  
  if (!next) {
    console.warn("No pending races available for transition");
    return null;
  }
  
  console.log(`Found next race: ${next.id} (${next.sessionName})`);
  
  // Update the race in our sessions list to be the current race
  const raceIndex = getRaceSessions().findIndex(r => r.id === next.id);
  if (raceIndex === -1) {
    console.error(`Race with ID ${next.id} not found in sessions list`);
    return null;
  }
  
  const race = getRaceSessions()[raceIndex];
  
  // Set as current race (don't change status - keep as 'pending')
  currentRace = { ...race };
  
  // Make sure the status is pending
  currentRace.status = 'pending';
  currentRace.isRunning = false;
  
  // Update in the sessions array too
  getRaceSessions()[raceIndex].status = 'pending';
  getRaceSessions()[raceIndex].isRunning = false;
  
  // Get a new next race (if any)
  nextRace = getNextRace();
  
  // Save changes
  saveRaceSessions();
  
  // Reset lap line tracker and other race structures
  resetLapsForRace(currentRace.id);
  
  // Emit events for UI updates
  emitEvent('currentRaceUpdated', currentRace);
  
  // Also publish via event emitter
  publish(EVENT_TYPES.RACE_SELECTED, currentRace);
  
  console.log(`Successfully transitioned to race ${currentRace.id}`);
  return currentRace;
}

// Update the setCurrentRaceStatus function to emit events
async function setCurrentRaceStatus(status) {
  if (!currentRace) {
    return;
  }
  currentRace.status = status;
  await saveRaceSessions();
  
  // Emit race status changed event
  emitter.emit('raceStatusChanged', status);
  
  // Also emit through socket if available
  if (socket) {
    socket.emit('raceStatusUpdated', { status });
  }
  
  return currentRace;
}

// Update race status change function to use the event emitter
function updateRaceStatus(status, additionalData = {}) {
  if (!currentRace) {
    console.error("Attempted to update race status, but no race is selected");
    return false;
  }

  currentRace.status = status;
  saveRaceSessions();

  // Use event emitter to notify all listeners
  emitter.emit(EVENT_TYPES.RACE_STATUS_CHANGED, {
    raceId: currentRace.id,
    status,
    ...additionalData
  });

  // Also emit via socket if available
  if (socket) {
    socket.emit('raceStatusUpdated', {
      raceId: currentRace.id,
      status,
      ...additionalData
    });
  }

  return true;
}

function addRace(raceName, mode) {
  try {
    if (!raceName || !mode) {
      console.error('Cannot add race: Missing race name or mode');
      return null;
    }

    // Generate unique ID for the race
    const raceId = uuidv4();
    
    // Create new race object
    const newRace = {
      id: raceId,
      name: raceName,
      mode: mode,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Add to raceSessions array
    raceSessions.push(newRace);
    
    // Save to file
    saveRaceSessions();
    
    // Publish event that race was added
    publish(EVENT_TYPES.RACE_ADDED, newRace);
    
    // Set as current race
    setCurrentRace(raceId);
    
    console.log(`Race added: ${raceName} (${mode})`);
    return newRace;
  } catch (error) {
    console.error('Error adding race:', error);
    return null;
  }
}

function setRaceStatus(status) {
  try {
    const currentRace = getCurrentRace();
    
    if (!currentRace) {
      console.error('Cannot update race status: No current race selected');
      return false;
    }
    
    // Update race status
    currentRace.status = status;
    currentRace.updatedAt = new Date().toISOString();
    
    // Save to file
    saveRaceSessions();
    
    console.log(`Race status updated: ${currentRace.name} (${status})`);
    return true;
  } catch (error) {
    console.error('Error updating race status:', error);
    return false;
  }
}

function startRace(raceId) {
  if (!raceId && currentRace) {
    raceId = currentRace.id;
  }
  
  if (!raceId) {
    console.error('No race ID provided to start race and no current race set');
    return { error: 'No race to start' };
  }
  
  const session = getRaceSessions().find((race) => Number(race.id) === Number(raceId));
  if (!session) {
    console.error(`Race with ID ${raceId} not found.`);
    return { error: `Race ${raceId} not found` };
  }
  
  if (session.status === 'completed') {
    console.error(`Cannot start completed race ${raceId}.`);
    return { error: 'Cannot start completed race' };
  }
  
  // Update the race in the sessions array
  const raceIndex = getRaceSessions().findIndex(r => r.id === Number(raceId));
  if (raceIndex !== -1) {
    getRaceSessions()[raceIndex].status = 'active';
    getRaceSessions()[raceIndex].mode = 'Safe';
    getRaceSessions()[raceIndex].startTime = new Date().toISOString();
    getRaceSessions()[raceIndex].isRunning = true;
  }
  
  // Update current race reference
  if (currentRace && currentRace.id === Number(raceId)) {
    currentRace.status = 'active';
    currentRace.mode = 'Safe';
    currentRace.startTime = new Date().toISOString();
    currentRace.isRunning = true;
  } else {
    // If the race to start isn't the current race, set it as current
    currentRace = { 
      ...session, 
      status: 'active',
      mode: 'Safe',
      startTime: new Date().toISOString(),
      isRunning: true
    };
  }
  
  // Save state to file
  saveRaceSessions();
  
  // Publish events
  publish(EVENT_TYPES.RACE_STATUS_CHANGED, {
    ...currentRace,
    status: 'active'
  });
  
  // Emit socket events
  emitEvent('raceStarted', { 
    raceId: currentRace.id,
    race: currentRace,
    status: 'active'
  });
  
  emitEvent('currentRaceUpdated', currentRace);
  emitEvent('raceModeUpdate', { mode: 'Safe' });
  
  console.log('Race started successfully:', currentRace);
  return currentRace;
}

// Update the main export block to include any functions that should be exported
export {
  getRaceSessions,
  getAllRaceSessions,
  saveRaceSessions,
  setCurrentRace,
  getCurrentRace,
  transitionToNextRace,
  addRaceSession,
  deleteRaceSession,
  editRaceSession,
  updateRaceMode,
  markRaceAsCompleted,
  getNextRace,
  assignCarsToDrivers,
  startRace,
  setSocket,
  updateRaceStatus,
  addRace,
  setRaceStatus,
};

