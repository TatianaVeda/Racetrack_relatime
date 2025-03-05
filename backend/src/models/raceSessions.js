//backend/src/models/raceSessions.js

/*manage race session data,
adding, editing, deleting, retrieving sessions */

import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { existsSync, readFileSync, writeFileSync } from 'fs'; 
import { resolve } from 'path';
const raceSessionsFile = resolve(__dirname, '../../data/raceSessions.json'); 
import { getSocketInstance, initSocket } from '../sockets/socketServer.js';
const raceSessions = [
  {
      "id": 2,
      "sessionName": "Race Name",
      "drivers": ["567890", "123456"],  // 🏎 Added driver here
      "status": "active"
  }
];

let currentRace = null;
let ioInstance = null; 

function attachSocketIO(io) {
  if (!ioInstance) {
    ioInstance = io;
    console.log("WebSocket attached to Race Sessions");
  } else {
    console.warn("WebSocket instance already attached.");
  }
}

function emitEvent(eventName, data) {
  if (!ioInstance) {
    console.error(`WebSocket instance is not available. Failed to emit event: ${eventName}`);
    return;
  }
  console.log(`WebSocket Event Emitted: ${eventName}`, data);
  ioInstance.emit(eventName, data);
}

setTimeout(() => {
  emitEvent('nextRaceUpdate', { message: "Test event triggered manually" });
}, 5000);

function validateUniqueDriverNames(drivers) { // validate unique driver names
  const driverNames = drivers.map(driver => driver.name);
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    throw new Error('Driver names must be unique within a race session.');
  }
}

function addRaceSession(sessionName, drivers) {
  validateUniqueDriverNames(drivers);

  const assignedCars = drivers
    .filter((driver) => driver.car !== null)
    .map((driver) => driver.car);

  if (new Set(assignedCars).size !== assignedCars.length) {
    throw new Error('Duplicate car assignments are not allowed.');
  }

  if (raceSessions.some(session => session.drivers.some(d => drivers.some(newD => newD.name === d.name)))) {
    throw new Error('A driver with the same name already exists in another race.');
  }

  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName,
    drivers, // array of drivers names
    status: 'pending',
  };

  raceSessions.push(newSession); // add the new session to the array
  emitEvent('raceAdded', newSession);
  saveRaceSessions();
  return newSession;
}  

function getAllRaceSessions() {
  return raceSessions;
}

function deleteRaceSession(id) {
  const index = raceSessions.findIndex((session) => session.id === id); // find the index of the session
  if (index === -1) return null; // if the session is not found

  const [deletedSession] = raceSessions.splice(index, 1);
  emitEvent('raceDeleted', { id: deletedSession.id });
  saveRaceSessions();
  return deletedSession;
}

function editRaceSession(id, updates) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); // reload race sessions from file

  const session = raceSessions.find((session) => session.id === id); // find the session by ID

  if (!session) return  { error: `Race session ${id} not found` };

  if (['active', 'completed'].includes(session.status)) { // prevent edits for active or completed sessions
    return { error: `Race session ${id} cannot be edited as it is ${session.status}.` };
  }
  
  if (updates.drivers) { // if the drivers are being updated
    validateUniqueDriverNames(updates.drivers); // validate the unique driver names
  }

  Object.assign(session, updates); // merge updates into the session
  emitEvent('nextRaceUpdate', session);
  saveRaceSessions();
  return session;
}

function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; // valid race modes
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' }; // if the mode is not valid

  currentRace.mode = mode; 
  emitEvent('raceModeUpdate', { mode }); // emit the event to all connected clients
  return currentRace; 
}

function getCurrentRace() {
  return currentRace || null;
}

function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' };

  console.log('Marking race as completed:', currentRace.id);
  if (currentRace.status === 'completed') return { error: 'Race already completed.' };
  const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].status = 'completed';
    raceSessions[raceIndex].endTime = new Date().toISOString();
    raceSessions[raceIndex].isRunning = false;
  }
  saveRaceSessions();
  
  emitEvent('raceCompleted', { raceId: currentRace.id, message: "Race has been completed" });

  currentRace = null; // reset the current race
  return { message: "Race successfully completed" }; 
}

function getNextRace() { 
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  if (!nextRace) return null;
  
  //point to drivers.map just in case //const driverNames = nextRace.drivers.map((d) => d.name);
    const driverNames = nextRace.drivers; // unique drivers names
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    console.error('Duplicate driver names detected in next race.');
    return { error: 'Duplicate driver names are not allowed.' };
  }
  return nextRace;
}

function setCurrentRace(raceId, mode = 'Safe') {
  raceSessions.forEach((session) => { // mark all other sessions as completed
    if (session.status === 'active') {
      session.status = 'completed';
    }
  });
  
  const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!race) return { error: "Race not found." };

  if (currentRace && currentRace.id === race.id && currentRace.status === 'active') {
    return { error: "Race is already set as current." };
  }
  console.log('Setting current race:', raceId, 'Initial Status:', race.status);
  race.status = 'active';

  currentRace = { 
    ...race,
    mode,
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  saveRaceSessions(); 
  emitEvent('currentRaceUpdated', currentRace);
  return currentRace;
}

function transitionToNextRace() {
  const nextRace = getNextRace();
  if (!nextRace) return null;

  currentRace = {
    ...nextRace,
    mode: 'Safe',
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  nextRace.status = 'active';
  emitEvent('leaderboardReset', { message: 'New race started!' });

  const upcomingRace = getNextRace(); //notify clients of the new next race session
  if (upcomingRace) {
    emitEvent('nextRaceUpdate', {
      message: 'Upcoming Race Session',
      nextRace: upcomingRace,
    });
  }

  saveRaceSessions();
  return currentRace;
}

function loadRaceSessions() {
  if (existsSync(raceSessionsFile)) {
    const data = readFileSync(raceSessionsFile, 'utf-8');
    try {
      const sessions = JSON.parse(data);
      raceSessions.splice(0, raceSessions.length, ...sessions);
      console.log('Loaded raceSessions:', JSON.stringify(sessions, null, 2));

      return sessions;
    } catch (err) {
      console.error('Error parsing raceSessions.json:', err.message);
      return [];
    }
  } else {
    console.warn('raceSessions.json not found. Returning empty array.');
    return raceSessions;
  }
}

raceSessions.push(...loadRaceSessions());

function saveRaceSessions() {
  try {
    writeFileSync(raceSessionsFile, JSON.stringify(raceSessions, null, 2));
    console.log('RaceSessions saved successfully.');
  } catch (err) {
    console.error('Error saving raceSessions.json:', err.message);
  }
}

function assignCarsToDrivers(raceId, assignments) {
  console.log('Received raceId:', raceId, 'Type:', typeof raceId);

  const numericRaceId = Number(raceId);
  if (isNaN(numericRaceId)) {
    console.error('Invalid raceId received:', raceId);
    return { error: 'Invalid raceId. Must be a number.' };
  }

  raceSessions.length = 0;
  raceSessions.push(...loadRaceSessions());
  console.log('Reloaded raceSessions:', JSON.stringify(raceSessions, null, 2));

  //const race = raceSessions.find((session) => session.id === numericRaceId);
  const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!race) {
    console.error('Race session not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race session with ID ${numericRaceId} not found.` };
  }

  assignments.forEach(({ driver, car }) => {
    const driverEntry = race.drivers.find((d) => d.name === driver);
    if (!driverEntry) {
      console.warn(`Driver ${driver} not found in race session ${numericRaceId}`);
      return;
    }
    driverEntry.car = car;
    console.log(`Assigned car ${car} to driver ${driver}`);
  });

  saveRaceSessions(); 
  console.log('Updated race session:', JSON.stringify(race, null, 2));
  return race;
}

function completeRace(raceId) {
  console.log(`Emitting raceCompleted for Race ID: ${raceId}`);
  const io = getSocketInstance(); // get the Socket.IO instance
  if (io) {
      io.emit('raceCompleted', { message: "Race has been completed", raceId });
  } else {
      console.error('⚠️ WebSocket instance is not available. Failed to emit raceCompleted.');
  }
}

function setNextRace(raceId) {
  console.log(`Emitting nextRaceUpdate for Race ID: ${raceId}`);
  const io = getSocketInstance(); 
  if (io) {
      io.emit('nextRaceUpdate', { message: "Next race is set", raceId });
  } else {
      console.error('WebSocket instance is not available. Failed to emit nextRaceUpdate.');
  }
}

export { // export the functions for use in other modules
  raceSessions,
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
  attachSocketIO,
  getNextRace,
  transitionToNextRace,
  assignCarsToDrivers,
  completeRace,
  setNextRace,
  initSocket,
};
