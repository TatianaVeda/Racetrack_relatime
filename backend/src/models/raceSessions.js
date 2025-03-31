//backend/src/models/raceSessions.js
/*manage race session data,
adding, editing, deleting, retrieving sessions */

import fs from 'fs'; 
import { fileURLToPath } from "url";
import path from 'path';
import { getSocketInstance } from '../sockets/socketServer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

// State variables
export let raceSessions = []; 
export let currentRace = null;
export let nextRace = null;
export let flagMode = null;
let lastSavedState = "";

// Initialize by loading race sessions from disk
loadRaceSessions();

// Emit events to socket clients
function emitEvent(eventName, data) {
  const ioInstance = getSocketInstance();
  if (ioInstance) {
    ioInstance.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`, data);
  } else {
    console.warn("Socket instance is not available for event:", eventName);
  } 
}

// Load race sessions from disk
export function loadRaceSessions() {
  try {
    if (fs.existsSync(raceSessionsFile)) {
      const data = fs.readFileSync(raceSessionsFile, 'utf8');
      raceSessions = JSON.parse(data);
      
      // Reset all races to pending unless they're finished
      raceSessions = raceSessions.map(session => ({
        ...session,
        status: session.status === 'finished' ? 'finished' : 'pending'
      }));
      
      console.log('Loaded race sessions:', raceSessions);
      saveRaceSessions(raceSessions);
      return raceSessions;
    }
    return [];
  } catch (error) {
    console.error('Error loading race sessions:', error);
    return [];
  }
}

// Get races with pending status
export function getPendingRaces() {
  return raceSessions.filter(race => race.status === 'pending');
}

// Update status of a race
export function updateRaceStatus(raceId, status) {
  try {
    console.log(`Updating race ${raceId} status to ${status}`);
    const raceIndex = raceSessions.findIndex(r => r.id === Number(raceId));
    
    if (raceIndex === -1) {
      console.error(`Race ${raceId} not found`);
      return null;
    }

    // Update the race status
    raceSessions[raceIndex].status = status;
    saveRaceSessions(raceSessions);

    // If race is finished, reset available races
    if (status === 'finished') {
      const nextAvailableRaces = raceSessions
        .filter(race => race.status !== 'finished')
        .map(race => ({
          ...race,
          status: 'pending'
        }));

      if (nextAvailableRaces.length > 0) {
        console.log('Available races after finish:', nextAvailableRaces);
        const nextRace = nextAvailableRaces[0];
        const ioInstance = getSocketInstance();
        
        if (ioInstance) {
          ioInstance.emit('nextRaceActivated', nextRace);
          ioInstance.emit('racesUpdated', raceSessions);
        }
        return nextRace;
      } else {
        console.log('No more races available');
      }
    }

    return raceSessions[raceIndex];
  } catch (error) {
    console.error('Error updating race status:', error);
    return null;
  }
}

// Reset all races to pending status
export function resetRaceStatuses() {
  raceSessions = raceSessions.map(race => ({
    ...race,
    status: 'pending'
  }));
  saveRaceSessions(raceSessions);
  return raceSessions;
}

// Get a specific race by ID
export function getRaceById(raceId) {
  return raceSessions.find(race => race.id === Number(raceId)) || null;
}

// Save races to disk
export function saveRaceSessions(sessions) {
  try {
    const currentState = JSON.stringify(sessions);

    if (currentState !== lastSavedState) {
      console.log('Saving sessions to disk...');
      fs.writeFileSync(raceSessionsFile, currentState, 'utf8');
      lastSavedState = currentState;
      console.log('Race sessions saved successfully.');
    }
  } catch (error) {
    console.error('Error saving race sessions:', error);
  }
}

// Get all race sessions
export function getAllRaceSessions() {
  console.log("Returning all races from memory:", raceSessions);
  const loadedRaces = loadRaceSessions();
  if (!Array.isArray(loadedRaces)) {
      console.error("loadRaceSessions() did not return an array!");
      return raceSessions;
  }
  
  if (loadedRaces.length > 0) {
      raceSessions.splice(0, raceSessions.length, ...loadedRaces);
  }

  return raceSessions;
}

// Add a new race session
export function addRaceSession(sessionName) {
  if (typeof sessionName !== 'string') {
    console.error('Invalid sessionName provided:', sessionName);
    return { error: 'Invalid session name.' };
  }
  raceSessions = loadRaceSessions();  
  const maxId = raceSessions.reduce((max, session) => Math.max(max, session.id), 0);
  const newId = maxId + 1;

  const newSession = {
    id: newId,
    sessionName,
    cars: [],
    status: 'pending',
  };

  raceSessions.push(newSession);
  saveRaceSessions(raceSessions);
  return newSession;
}  

// Delete a race session
export function deleteRaceSession(raceId) {
  raceSessions = loadRaceSessions();
  const index = raceSessions.findIndex((session) => session.id === Number(raceId));
  if (index === -1) return null;

  const [deleted] = raceSessions.splice(index, 1);
  saveRaceSessions(raceSessions);

  emitEvent('raceDeleted', { id: deleted.id });  
  return deleted;
}

// Edit a race session
export function editRaceSession(raceId, updated) {
  raceSessions = loadRaceSessions();
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) return  { error: `Race session ${raceId} not found` };

  if (['started', 'completed'].includes(session.status)) {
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
  
  Object.assign(session, updated);
  saveRaceSessions(raceSessions);
  emitEvent('raceUpdated', session);
  return session;
}

// Add/edit cars to race (bulk-assign)
export function assignCarsToDrivers(raceId, assignments) {
  raceSessions = loadRaceSessions();
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race ${raceId} not found.` };
  }
  
  if (!session.cars) {
    session.cars = [];
  }
   
  for (const { carNumber, driver } of assignments) { 
    if (session.cars.length >= 8) {
      console.warn(`Cannot add more cars to race ${raceId}. Max limit reached.`);
      return { error: 'Cannot add more than 8 cars.' };
    }
    
    if (!carNumber || !driver) {
      console.warn('Skipping invalid assignment: missing carNumber or driver');
      continue;
    }
    
    if (session.cars.some(c => c.number === carNumber)) {
      console.warn(`Car #${carNumber} already exists in race ${raceId}.`);
      continue;
    }
    
    if (session.cars.some(c => c.driver === driver)) {
      console.warn(`Driver ${driver} is already assigned to another car in race ${raceId}.`);
      return { error: `Driver ${driver} is already assigned to another car.` };
    }
    
    //adding car to the session
    session.cars.push({ number: carNumber, driver });
  }
  
  saveRaceSessions(raceSessions); 
  console.log('Updated race session:', JSON.stringify(session, null, 2));
  emitEvent('raceUpdated', session);
  return session;
}

// Set current race
export function setCurrentRace(raceId, mode = 'Safe') {
  const session = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!session) return null;

  console.log('Setting current race:', raceId, 'Initial Status:', session.status);
  session.status = 'started';

  // FIX: 'race' was undefined, use 'session' instead
  currentRace = { 
    ...session,
    status: 'active',
    mode,
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  saveRaceSessions(raceSessions); 
  emitEvent('currentRaceUpdated', currentRace);
  return currentRace;
}

// Update race mode
export function updateRaceMode(mode) {
  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish'];
  if (!validModes.includes(mode)) {
    console.error(`Invalid race mode: ${mode}`);
    return { error: 'Invalid race mode' };
  }
  
  console.log(`Updating race mode to: ${mode}`);
  flagMode = mode; // Also update the global flag mode
  return { mode };
}

// Get current race
export function getCurrentRace() {
  if (!currentRace) {
    const pendingRace = raceSessions.find((race) => race.status === "pending");
    if (pendingRace) {
      currentRace = { ...pendingRace };
    }
  }
  return currentRace || null;
}

// Mark race as completed
export function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' };
  console.log('Marking race as completed:', currentRace.id);
  if (currentRace.status === 'completed') return { error: 'Race already completed.' };
  
  const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].isRunning = false; 
    raceSessions[raceIndex].endTime = new Date().toISOString();
    raceSessions[raceIndex].status = 'completed';
    
    saveRaceSessions(raceSessions);
    emitEvent('raceCompleted', currentRace);
    
    const completedRaceId = currentRace.id;
    currentRace = null;
    return completedRaceId;
  } else {
    console.error(`Race with ID ${currentRace.id} not found in raceSessions.`);
    return { error: 'Race not found in raceSessions.' };
  }
}

// Get next race
export function getNextRace() { 
  const pendingRaces = raceSessions.filter(race => race.status === 'pending');
  console.log('Available pending races:', pendingRaces);
  return pendingRaces[0] || null;
}

// Transition to next race
export function transitionToNextRace() {
  const nextAvailableRace = getNextRace();
  if (!nextAvailableRace) return null;

  currentRace = {
    ...nextAvailableRace,
    mode: 'Safe',
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };
  
  // Update the race status in the main array too
  const raceIndex = raceSessions.findIndex(r => r.id === nextAvailableRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].status = 'started';
  }
  
  emitEvent('nextRaceActivated', currentRace);
  saveRaceSessions(raceSessions);
  return currentRace;
}

// Save race data with nice formatting
export function saveRaceData(raceData) {
  try {
    fs.writeFileSync(raceSessionsFile, JSON.stringify(raceData, null, 2));
    console.log("Race data saved with formatting.");
  } catch (error) {
    console.error("Error saving race data:", error);
  }
}