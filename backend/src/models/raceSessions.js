//backend/src/models/raceSessions.js
/**
 * Race Session Management Module
 * 
 * Manages race session data including:
 * - Creating, updating, deleting race sessions
 * - Managing race state transitions
 * - Handling flag modes
 * - Persisting data to file
 */

import fs from 'fs'; 
import { fileURLToPath } from 'url';
import path from 'path';

// Setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../../data');
const raceSessionsFile = path.resolve(dataDir, 'raceSessions.json'); 

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log(`Created data directory at ${dataDir}`);
  } catch (err) {
    console.error(`Failed to create data directory: ${err.message}`);
  }
}

import { initSocket, getSocketInstance } from '../sockets/socketServer.js';

// State management variables
export let raceSessions = []; // Array to store race sessions
let currentRace = null;

// Global state variables that will be stored in the JSON file
let sessionState = {
  flagMode: 'Danger',
  isRaceFinished: false,
  isRaceSessionEnded: false
};

// File data structure to maintain in a single JSON
let fileData = {
  raceSessions: [],
  sessionState: {
    flagMode: 'Danger',
    isRaceFinished: false,
    isRaceSessionEnded: false
  }
};

// Initialize by loading any existing race sessions
try {
  const loadedData = loadRaceSessions();
  raceSessions = loadedData.raceSessions;
  sessionState = loadedData.sessionState;
  console.log(`Loaded ${raceSessions.length} race sessions from file`);
} catch (err) {
  console.error(`Failed to load initial race sessions: ${err.message}`);
}

/**
 * Attaches Socket.IO instance
 * @param {Object} io - Socket.IO instance
 */
function attachSocketIO(io) {
  initSocket(io);
  console.log("WebSocket attached to Race Sessions via initSocket");
}

/**
 * Emits an event through Socket.IO
 * @param {string} eventName - Name of the event to emit
 * @param {*} data - Data to send with the event
 */
function emitEvent(eventName, data) {
  const io = getSocketInstance();
  if (io) {
    io.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`);
  } else {
    console.warn("Socket instance is not available");
  } 
}

//====================================
// FILE OPERATIONS
//====================================

/**
 * Load race sessions and state from JSON file
 * @returns {Object} Object containing raceSessions and sessionState
 */
function loadRaceSessions() {
  // If file doesn't exist, create it with empty data
  if (!fs.existsSync(raceSessionsFile)) {
    console.log('raceSessions.json not found, creating empty file.');
    const initialData = {
      raceSessions: [],
      sessionState: {
        flagMode: 'Danger',
        isRaceFinished: false,
        isRaceSessionEnded: false
      }
    };
    fs.writeFileSync(raceSessionsFile, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  
  try {
    const data = fs.readFileSync(raceSessionsFile, 'utf-8');
    if (!data || data.trim() === '') {
      console.log('Empty raceSessions.json file, returning empty data.');
      return {
        raceSessions: [],
        sessionState: {
          flagMode: 'Danger',
          isRaceFinished: false,
          isRaceSessionEnded: false
        }
      };
    }
    
    const fileData = JSON.parse(data);
    console.log(`Successfully loaded race data with ${fileData.raceSessions?.length || 0} race sessions`);
    
    // Set the global session state
    sessionState = fileData.sessionState || {
      flagMode: 'Danger',
      isRaceFinished: false,
      isRaceSessionEnded: false
    };
    
    // Ensure IDs are numbers in race sessions
    const sessions = fileData.raceSessions || [];
    return {
      raceSessions: sessions.map((session) => ({
        ...session,
        id: Number(session.id),
      })),
      sessionState
    };
  } catch (err) {
    console.error(`Error parsing raceSessions.json: ${err.message}`);
    // Don't overwrite the file if there's a parsing error
    return {
      raceSessions: [], 
      sessionState: {
        flagMode: 'Danger',
        isRaceFinished: false,
        isRaceSessionEnded: false
      }
    };
  }
}

/**
 * Save race sessions and state to JSON file
 * @returns {boolean} True if save was successful
 */
function saveRaceSessions() {
  try {
    // Check if the directory exists, create it if not
    const dir = path.dirname(raceSessionsFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Prepare the data to save
    const dataToSave = {
      raceSessions,
      sessionState
    };
    
    // Write the file with pretty formatting
    fs.writeFileSync(raceSessionsFile, JSON.stringify(dataToSave, null, 2));
    
    const totalLaps = raceSessions.reduce((total, race) => {
      return total + race.cars.reduce((carTotal, car) => {
        return carTotal + (car.laps?.length || 0);
      }, 0);
    }, 0);
    
    console.log(`Race data saved successfully. Sessions: ${raceSessions.length}, Flag Mode: ${sessionState.flagMode}, Total Laps: ${totalLaps}`);
    return true;
  } catch (err) {
    console.error(`Error saving raceSessions.json: ${err.message}`);
    return false;
  }
}

//====================================
// RACE SESSION MANAGEMENT
//====================================

/**
 * Get all race sessions, ensuring they're freshly loaded
 * @returns {Array} Array of race sessions
 */
function getAllRaceSessions() {
  // Load fresh data from the file
  const loadedData = loadRaceSessions();
  
  // Update the in-memory arrays
  raceSessions = loadedData.raceSessions || [];
  sessionState = loadedData.sessionState || {
    flagMode: 'Danger',
    isRaceFinished: false,
    isRaceSessionEnded: false
  };
  
  return raceSessions;
}

/**
 * Add a new race session
 * @param {string} sessionName - Name of the session
 * @returns {Object} The newly created session
 */
function addRaceSession(sessionName) {
  // Load fresh data before adding
  getAllRaceSessions();
  
  // Generate a unique ID
  const maxId = raceSessions.length > 0 
    ? Math.max(...raceSessions.map(s => s.id))
    : 0;
  
  const newSession = {
    id: maxId + 1,
    sessionName,
    cars: [],
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  // Add to the in-memory array
  raceSessions.push(newSession);
  
  // Persist to file
  saveRaceSessions();
  
  // Notify clients
  emitEvent('raceAdded', newSession);
  
  return newSession;
}  

/**
 * Delete a race session
 * @param {number} raceId - ID of the session to delete
 * @returns {Object|null} The deleted session or null if not found
 */
function deleteRaceSession(raceId) {
  // Load fresh data before deleting
  getAllRaceSessions();
  
  // Find the session
  const index = raceSessions.findIndex((session) => session.id === Number(raceId));
  if (index === -1) return { error: `Race ${raceId} not found` };

  // Prevent deletion of active or completed races
  const session = raceSessions[index];
  if (session.status === 'active') {
    return { error: `Cannot delete race ${raceId} because it is currently active` };
  }
  if (session.status === 'completed') {
    return { error: `Cannot delete race ${raceId} because it is already completed` };
  }

  // Remove from the array
  const [deleted] = raceSessions.splice(index, 1);
  
  // Persist to file
  saveRaceSessions();

  // Notify clients
  emitEvent('raceDeleted', { id: deleted.id });
  
  return deleted;
}

/**
 * Edit a race session
 * @param {number} raceId - ID of the session to edit
 * @param {Object} updated - Updated properties
 * @returns {Object} The updated session
 */
function editRaceSession(raceId, updated) {
  // Load fresh data before editing
  getAllRaceSessions();
  
  // Find the session
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) return { error: `Race session ${raceId} not found` };

  // Prevent edits for active or completed sessions
  if (['active', 'completed'].includes(session.status)) {
    return { error: `Race session ${raceId} cannot be edited as it is ${session.status}.` };
  }
  
  // Update properties
  if (typeof updated.sessionName === 'string') {
    session.sessionName = updated.sessionName;
  }
  if (typeof updated.status === 'string') {
    session.status = updated.status;
  }
  
  // Add updatedAt timestamp
  session.updatedAt = new Date().toISOString();
  
  // Persist to file
  saveRaceSessions();
  
  // Notify clients
  emitEvent('raceUpdated', session);
  
  return session;
}

/**
 * Assign cars to drivers in a race
 * @param {number} raceId - ID of the race
 * @param {Array} assignments - Array of car/driver assignments
 * @returns {Object} The updated session
 */
function assignCarsToDrivers(raceId, assignments) {
  // Load fresh data before assigning
  getAllRaceSessions();
  
  // Find the session
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race ${raceId} not found.` };
  }
  
  // Initialize cars array if it doesn't exist
  if (!session.cars) {
    session.cars = [];
  }
  
  // Validate and process assignments
  for (const { carNumber, driver } of assignments) {
    // Validate maximum cars
    if (session.cars.length >= 8) {
      return { error: 'Cannot add more than 8 cars.' };
    }
    
    // Validate required fields
    if (!carNumber || !driver) {
      console.warn('Skipping invalid assignment: missing data', { carNumber, driver });
      continue;
    }
    
    // Check for duplicates
    if (session.cars.some(c => c.number === carNumber)) {
      console.warn(`Car #${carNumber} already exists in the race`);
      // Update the driver instead of adding a new car
      const existingCar = session.cars.find(c => c.number === carNumber);
      existingCar.driver = driver;
      continue;
    }
    
    // Check for duplicate drivers
    if (session.cars.some(c => c.driver === driver)) {
      console.warn(`Driver ${driver} is already assigned`);
    }
    
    // Add new car/driver pair with empty laps array
    session.cars.push({ 
      number: carNumber, 
      driver,
      laps: [],
      fastestLap: null
    });
  }
  
  // Add updatedAt timestamp
  session.updatedAt = new Date().toISOString();
  
  // Persist to file
  saveRaceSessions();
  
  // Notify clients
  emitEvent('raceUpdated', session);
  
  return session;
}

/**
 * Set the current race
 * @param {number} raceId - ID of the race to set as current
 * @param {string} mode - Initial race mode
 * @returns {Object} The current race
 */
function setCurrentRace(raceId, mode = 'Safe') {
  // Load fresh data before setting current race
  getAllRaceSessions();
  
  // Find the session
  const session = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!session) return null;

  console.log('Setting current race:', raceId, 'Initial Status:', session.status);
  
  // Update session status
  session.status = 'active';
  
  // Set up the current race object
  currentRace = { 
    ...session,
    mode,
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  // Persist to file
  saveRaceSessions();
  
  // Notify clients
  emitEvent('currentRaceUpdated', currentRace);
  
  return currentRace;
}

/**
 * Update the current race mode
 * @param {string} mode - New race mode
 * @returns {Object} The updated current race
 */
function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; 
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' }; 

  // Update the current race
  currentRace.mode = mode;
  
  // Update the corresponding session in the array
  const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].mode = mode;
    
    // If mode is Finish, update status
    if (mode === 'Finish') {
      raceSessions[raceIndex].status = 'finishing';
    }
    
    // Persist to file
    saveRaceSessions();
  }
  
  // Notify clients
  emitEvent('raceModeUpdate', { mode });
  
  return currentRace; 
}

/**
 * Get the current race
 * @returns {Object|null} The current race or null if none
 */
function getCurrentRace() {
  return currentRace || null;
}

/**
 * Mark the current race as completed
 * @returns {Object} The completed race
 */
function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' };
  
  console.log('Marking race as finished:', currentRace.id);
  
  if (currentRace.status === 'finishing') return { error: 'Race already finished.' };
  
  // Find and update the race in the sessions array
  const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
  if (raceIndex !== -1) {
    // Update the race in the sessions array
    raceSessions[raceIndex].isRunning = false;
    raceSessions[raceIndex].endTime = new Date().toISOString();
    raceSessions[raceIndex].status = 'finishing';  // Change to 'finishing' instead of 'completed'
    
    // Important: Update the currentRace reference with the latest data
    currentRace = { ...raceSessions[raceIndex] };
    
    console.log('Race marked as finishing, updated currentRace:', currentRace);
    
    // Persist to file
    saveRaceSessions();
    
    // Notify clients about the finished race
    emitEvent('raceCompleted', { status: 'finishing', id: currentRace.id });
    
    // Send the updated current race to all clients
    emitEvent('currentRaceUpdated', currentRace);
    
    return { id: currentRace.id, status: 'finishing' };
  }
  
  return { error: 'Race not found in active sessions.' };
}

/**
 * End a race session completely, removing it from active races
 * @param {number} raceId - ID of the race to end
 * @returns {Object} Result of the operation
 */
function endRaceSession(raceId) {
  if (!raceId && currentRace) {
    raceId = currentRace.id;
  }
  
  if (!raceId) {
    return { error: 'No race ID provided and no current race.' };
  }
  
  console.log('Ending race session:', raceId);
  
  // Find and remove the race from sessions
  const raceIndex = raceSessions.findIndex(r => r.id === Number(raceId));
  
  if (raceIndex === -1) {
    return { error: `Race with ID ${raceId} not found.` };
  }
  
  // Get the race before removing it
  const race = raceSessions[raceIndex];
  
  // Update the race status to completed if not already
  if (race.status !== 'completed') {
    race.status = 'completed';
    race.endTime = new Date().toISOString();
    race.isRunning = false;
  }
  
  // Archive the race in a separate field or structure if needed
  // Remove from active races array
  raceSessions.splice(raceIndex, 1);
  
  // Save the updated race sessions
  saveRaceSessions();
  
  // Reset current race if it was the one ended
  if (currentRace && currentRace.id === Number(raceId)) {
    currentRace = null;
  }
  
  // Notify clients about the ended session
  emitEvent('raceSessionEnded', { id: raceId, status: 'ended' });
  
  return { status: 'success', message: 'Race session ended successfully' };
}

/**
 * Get the next race in the queue
 * @returns {Object|null} The next pending race or null if none
 */
function getNextRace() { 
  // Load fresh data
  getAllRaceSessions();
  
  // Find the first pending race
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  return nextRace || null;
}

/**
 * Transition to the next race
 * @returns {Object|null} The new current race or null if none
 */
function transitionToNextRace() {
  const nextRace = getNextRace();
  if (!nextRace) return null;

  // Set up the current race
  currentRace = {
    ...nextRace,
    mode: 'Danger', // Start in Danger mode
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  // Update the race in the sessions array
  const raceIndex = raceSessions.findIndex(r => r.id === nextRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].status = 'active';
    raceSessions[raceIndex].mode = 'Danger';
    
    // Persist to file
    saveRaceSessions();
  }
  
  // Notify clients
  emitEvent('currentRaceUpdated', currentRace);
  
  return currentRace;
}

/**
 * Updates the flag mode and persists all state
 * @param {string} mode - The new flag mode
 * @returns {Object} The updated session state
 */
function updateFlagMode(mode) {
  sessionState.flagMode = mode;
  
  // If mode is Finish, also update race finished state
  if (mode === 'Finish') {
    sessionState.isRaceFinished = true;
    
    // Update current race status if it exists
    if (currentRace) {
      const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
      if (raceIndex !== -1) {
        raceSessions[raceIndex].status = 'finishing';
        raceSessions[raceIndex].isRunning = false;
        currentRace = { ...raceSessions[raceIndex] };
      }
    }
  } else if (mode === 'Danger') {
    // Reset race finished state when going back to Danger mode
    sessionState.isRaceFinished = false;
  }
  
  // Save updated state to the single file
  saveRaceSessions();
  
  return sessionState;
}

/**
 * Update session state properties and save to file
 * @param {Object} updatedState - New state properties to apply
 * @returns {Object} Updated session state
 */
function updateSessionState(updatedState) {
  // Update the session state with the provided properties
  sessionState = {
    ...sessionState,
    ...updatedState
  };
  
  // Save to file
  saveRaceSessions();
  
  return sessionState;
}

/**
 * Gets the current session state
 * @returns {Object} The current session state
 */
function getSessionState() {
  return sessionState;
}

/**
 * Initializes the race session data
 * Loads race sessions and session state from persistent storage
 */
function initializeRaceData() {
  // Load all data from the single JSON file
  const loadedData = loadRaceSessions();
  
  // Update in-memory state
  raceSessions = loadedData.raceSessions || [];
  sessionState = loadedData.sessionState || {
    flagMode: 'Danger',
    isRaceFinished: false,
    isRaceSessionEnded: false
  };
  
  // Find current race if it exists
  if (raceSessions.length > 0) {
    // First look for a race in "finishing" state
    let activeRace = raceSessions.find(race => race.status === 'finishing');
    
    // If no finishing race, look for an active race
    if (!activeRace) {
      activeRace = raceSessions.find(race => race.status === 'active');
    }
    
    currentRace = activeRace || null;
    
    // If there's an active race, make sure states are consistent
    if (currentRace) {
      console.log(`Found active race: ${currentRace.id}, status: ${currentRace.status}`);
      
      // Make sure mode is set
      if (!currentRace.mode) {
        currentRace.mode = currentRace.status === 'finishing' ? 'Finish' : 'Safe';
        console.log(`Setting default race mode to ${currentRace.mode}`);
      }
      
      // If race is finishing, make sure flag mode is Finish
      if (currentRace.status === 'finishing') {
        console.log('Fixing inconsistency: Race is finishing - setting flag mode to Finish');
        sessionState.flagMode = 'Finish';
        sessionState.isRaceFinished = true;
      } else if (currentRace.status === 'active') {
        // For active races, synchronize flag mode with race mode
        console.log(`Race is active - setting flag mode to ${currentRace.mode}`);
        sessionState.flagMode = currentRace.mode;
      }
      
      // If race is active but flag mode is Finish, update race status
      if (currentRace.status === 'active' && sessionState.flagMode === 'Finish') {
        console.log('Fixing inconsistency: Flag mode is Finish but race is active');
        currentRace.status = 'finishing';
        currentRace.isRunning = false;
        const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
        if (raceIndex !== -1) {
          raceSessions[raceIndex].status = 'finishing';
          raceSessions[raceIndex].isRunning = false;
        }
      }
      
      // Save any changes
      saveRaceSessions();
    } else {
      // No active race, ensure default flag mode
      if (!sessionState.flagMode) {
        console.log("No active race, setting default flag mode to Danger");
        sessionState.flagMode = 'Danger';
        saveRaceSessions();
      }
    }
  } else {
    // No races at all, ensure default flag mode
    if (!sessionState.flagMode) {
      console.log("No races found, setting default flag mode to Danger");
      sessionState.flagMode = 'Danger';
      saveRaceSessions();
    }
  }
  
  console.log('Initialized race data:', { 
    sessions: raceSessions.length, 
    currentRace: currentRace?.id,
    flagMode: sessionState.flagMode,
    isRaceFinished: sessionState.isRaceFinished
  });
  
  return {
    races: raceSessions,
    currentRace,
    nextRace: getNextRace(),
    ...sessionState
  };
}

//====================================
// LAP DATA MANAGEMENT
//====================================

/**
 * Gets all laps for a specific race
 * @param {number} raceId - ID of the race
 * @returns {Array} Array of lap entries for the race
 */
function getLaps(raceId) {
  const data = loadRaceSessions();
  
  // Find the race
  const race = data.raceSessions.find(session => Number(session.id) === Number(raceId));
  if (!race) {
    return [];
  }
  
  // Extract lap data from all cars in the race
  const laps = [];
  for (const car of race.cars || []) {
    for (const lap of car.laps || []) {
      laps.push({
        raceId: Number(raceId),
        car: Number(car.number),
        driver: car.driver,
        lapTime: lap.lapTime,
        timestamp: lap.timestamp
      });
    }
  }
  
  return laps;
}

/**
 * Adds a lap entry and saves it to the file
 * @param {number} raceId - ID of the race
 * @param {number} car - Car number
 * @param {string} driver - Driver name
 * @param {number} lapTime - Optional lap time in milliseconds (if null, will calculate based on timestamps)
 * @returns {Object} The added lap entry or error
 */
function addLap(raceId, car, driver, lapTime = null) {
  if (!raceId || !driver || !car) {
    return { error: 'Required fields (raceId, driver, car) are missing.' };
  }

  // Load fresh data before adding lap
  getAllRaceSessions();
  
  // Find the race
  const race = raceSessions.find(session => Number(session.id) === Number(raceId));
  if (!race) {
    return { error: `Invalid race ID: ${raceId}` };
  }
  
  // Find the car
  let carObj = race.cars.find(c => Number(c.number) === Number(car) && c.driver === driver);
  if (!carObj) {
    return { error: `Car #${car} with driver "${driver}" not found in race ${raceId}` };
  }
  
  // Initialize laps array if it doesn't exist
  if (!carObj.laps) {
    carObj.laps = [];
  }
  
  const now = Date.now();
  
  // Check for duplicate laps (within 1 second to avoid accidental double-presses)
  const DUPLICATE_LAP_INTERVAL = 1000; // Reduced from 3000ms to 1000ms
  const lastLap = carObj.laps.length > 0 ? carObj.laps[carObj.laps.length - 1] : null;
  
  if (lastLap && (now - lastLap.timestamp) < DUPLICATE_LAP_INTERVAL) {
    console.warn(`Ignoring potential duplicate lap for driver ${driver} with car #${car} - too soon after previous lap`);
    // Instead of returning error, just return the last lap entry with a flag
    return {
      raceId: Number(raceId),
      car: Number(car),
      driver,
      lapTime: lastLap.lapTime,
      timestamp: lastLap.timestamp,
      isDuplicate: true,
      lapCount: carObj.laps.length
    };
  }
  
  let calculatedLapTime = null;
  let isWarmupLap = false;
  
  // If this is the first lap, it's just recording the timestamp (warmup lap)
  if (carObj.laps.length === 0) {
    isWarmupLap = true;
    calculatedLapTime = null; // No lap time for warmup lap
  } else if (lapTime !== null) {
    // If a lap time was explicitly provided, use it
    calculatedLapTime = lapTime;
  } else {
    // Calculate lap time from timestamps
    const previousLap = carObj.laps[carObj.laps.length - 1];
    calculatedLapTime = now - previousLap.timestamp;
  }
  
  // Create new lap entry
  const lapEntry = { 
    timestamp: now,
    lapTime: calculatedLapTime
  };
  
  // Add to car's laps array
  carObj.laps.push(lapEntry);
  
  // Update fastest lap if this isn't a warmup lap
  if (!isWarmupLap) {
    if (carObj.fastestLap === null || carObj.fastestLap === undefined) {
      carObj.fastestLap = calculatedLapTime;
    } else if (calculatedLapTime < carObj.fastestLap) {
      carObj.fastestLap = calculatedLapTime;
    }
  }
  
  // Persist to file
  saveRaceSessions();
  
  console.log(`${isWarmupLap ? 'Warmup lap' : 'Lap'} recorded for race ${raceId}, driver ${driver}, car ${car}${!isWarmupLap ? ': ' + calculatedLapTime + 'ms' : ''}`);
  
  return {
    raceId: Number(raceId),
    car: Number(car),
    driver,
    lapTime: calculatedLapTime,
    isWarmupLap,
    lapCount: carObj.laps.length,
    timestamp: now
  };
}

/**
 * Gets the current leaderboard for a specific race
 * @param {number} raceId - ID of the race
 * @returns {Array} Array of leaderboard entries
 */
function getStoredLeaderboard(raceId) {
  // Load fresh data
  getAllRaceSessions();
  
  // Find the race
  const race = raceSessions.find(session => Number(session.id) === Number(raceId));
  if (!race) {
    return [];
  }
  
  // Create leaderboard from car data
  const leaderboard = race.cars
    .filter(car => {
      // Only include cars with at least one timed lap (more than warmup lap)
      return car.laps && car.laps.length > 1 && car.fastestLap !== null;
    })
    .map(car => ({
      car: Number(car.number),
      driver: car.driver,
      fastestLap: car.fastestLap,
      currentLap: car.laps.length - 1, // Subtract 1 to not count warmup lap
      lapTimes: car.laps
        .filter(lap => lap.lapTime !== null) // Only timed laps
        .map(lap => lap.lapTime)
    }))
    .sort((a, b) => a.fastestLap - b.fastestLap);
  
  return leaderboard;
}

/**
 * Resets laps for a specific race
 * @param {number} raceId - ID of the race
 * @returns {Object} Status message
 */
function resetLapsForRace(raceId) {
  // Load fresh data
  getAllRaceSessions();
  
  // Find the race
  const race = raceSessions.find(session => Number(session.id) === Number(raceId));
  if (!race) {
    return { error: `Race with ID ${raceId} not found` };
  }
  
  // Count total laps before reset
  const totalLaps = race.cars.reduce((total, car) => {
    return total + (car.laps?.length || 0);
  }, 0);
  
  // Reset lap data for all cars in the race
  for (const car of race.cars) {
    car.laps = [];
    car.fastestLap = null;
  }
  
  // Persist to file
  saveRaceSessions();
  
  return { message: `Reset ${totalLaps} laps for race ID ${raceId}` };
}

// Export the functions
export {
  loadRaceSessions,
  saveRaceSessions,
  addRaceSession, 
  getAllRaceSessions, 
  deleteRaceSession,
  editRaceSession,
  setCurrentRace,
  updateRaceMode,
  getCurrentRace,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
  assignCarsToDrivers,
  attachSocketIO,
  endRaceSession,
  updateFlagMode,
  updateSessionState,
  getSessionState,
  initializeRaceData,
  getLaps,
  addLap,
  getStoredLeaderboard,
  resetLapsForRace
};

