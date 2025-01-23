//backend/src/models/raceSessions.js

/*manage race session data,
adding, editing, deleting, retrieving sessions */

const fs = require('fs'); 
const path = require('path');
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

const raceSessions = []; // Array to store race sessions
let currentRace = null;
let ioInstance = null; 

function attachSocketIO(io) {
  ioInstance = io;
}

function emitEvent(eventName, data) {
  if (ioInstance) ioInstance.emit(eventName, data);
}

function addRaceSession(sessionName, drivers) {
 const assignedCars = drivers
  .filter((driver) => driver.car !== null)
  .map((driver) => driver.car);

  if (new Set(assignedCars).size !== assignedCars.length) {
    throw new Error('Duplicate car assignments are not allowed.');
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
  if (index !== -1) return null; // if the session is not found
  
  const [deletedSession] = raceSessions.splice(index, 1);
  emitEvent('raceDeleted', { id: deletedSession.id });
  saveRaceSessions();
  return deletedSession;
}

function editRaceSession(id, updates) {
  const session = raceSessions.find((session) => session.id === id); // find the session by ID
  if (!session) return null; 

  Object.assign(session, updates); // merge updates into the session
  emitEvent('raceUpdated', session);
  saveRaceSessions();
  return session;
}
function setCurrentRace(raceId, mode = 'Safe') {
  const race = raceSessions.find((session) => session.id === raceId);
  if (!race) return null;

  currentRace = { 
    ...race,
    mode, // default mode is 'safe'
    timer: 600, // default timer, 10 mins
    startTime: new Date().toISOString(), // logging the start time
    endTime: null, // set the end time later
    isRunning: true, // race is now active
  };

  emitEvent('currentRaceUpdated', currentRace);
  return currentRace;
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
  return currentRace;
}

function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' };

  currentRace.isRunning = false; 
  currentRace.endTime = new Date().toISOString(); // log the end time
  currentRace.status = 'completed'; // mark the race as completed

  emitEvent('raceCompleted', currentRace); // emit the event to all connected clients
  const completedRace = currentRace; // save the completed race
  currentRace = null; // reset the current race
  return completedRace; 
}

function getNextRace() { 
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  if (!nextRace) return null;

  const driverNames = nextRace.drivers; // unique drivers names
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    console.error('Duplicate driver names detected in next race.');
    return { error: 'Duplicate driver names are not allowed.' };
  }

  return nextRace;
}

function transitionToNextRace() {
  const nextRace = getNextRace();
  if (!nextRace) return null;

  currentRace = {
    ...nextRace,
    mode: 'Safe',
    timer: 600, // default 10-minute timer
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  nextRace.status = 'active';
  emitEvent('nextRaceActivated', currentRace);
  return currentRace;
}

function assignCarsToDrivers(raceId, assignments) {
  console.log('DEBUG: Current raceSessions:', JSON.stringify(raceSessions, null, 2)); // Log all race sessions
  console.log('DEBUG: Looking for raceId:', raceId);

  const race = raceSessions.find((session) => session.id === raceId);
  if (!race) {
    console.error('DEBUG: Race session not found for ID:', raceId); // Log specific error
    return { error: 'Race session not found' };
  }

  const assignedCars = assignments.map((a) => a.car); // No duplicate car assignments
  if (new Set(assignedCars).size !== assignedCars.length) {
    throw new Error('Duplicate car assignments are not allowed.');
  }

  assignments.forEach(({ driver, car }) => {
    const driverEntry = race.drivers.find((d) => d.name === driver);
    if (driverEntry) {
      driverEntry.car = car;
    }
  });

  emitEvent('raceUpdated', race);
  return race;
}

function setCurrentRace(raceId, mode = 'Safe') {
  const race = raceSessions.find((session) => session.id === raceId); 
  if (!race) return null;

  currentRace = { 
    ...race,
    mode,
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };

  emitEvent('currentRaceUpdated', currentRace);
  return currentRace;
}

function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish'];
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' };

  currentRace.mode = mode;
  emitEvent('raceModeUpdate', { mode });
  return currentRace;
}

function getCurrentRace() {
  return currentRace;
}

function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' }; 

  currentRace.isRunning = false;
  currentRace.endTime = new Date().toISOString();
  currentRace.status = 'completed';

  emitEvent('raceCompleted', currentRace);
  const completedRace = currentRace;
  currentRace = null;
  return completedRace;
}

function getNextRace() {
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  if (!nextRace) return null;

  const driverNames = nextRace.drivers.map((d) => d.name);
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    console.error('Duplicate driver names detected in next race.');
    return { error: 'Duplicate driver names are not allowed.' };
  }

  return nextRace;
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
  emitEvent('nextRaceActivated', currentRace);
  return currentRace;
}

function loadRaceSessions() {
  if (fs.existsSync(raceSessionsFile)) {
    const data = fs.readFileSync(raceSessionsFile, 'utf-8');
    try {
      const sessions = JSON.parse(data);
      console.log('Loaded raceSessions:', JSON.stringify(sessions, null, 2));

      sessions.forEach((session) => {
        if (typeof session.id !== 'number') {
          console.error(`Non-numeric ID found: ${session.id}`);
        }
      });

      return sessions.map((session) => ({
        ...session,
        id: Number(session.id),
      }));
    } catch (err) {
      console.error('Error parsing raceSessions.json:', err.message);
      return [];
    }
  } else {
    console.warn('raceSessions.json not found. Returning empty array.');
    return [];
  }
}

function saveRaceSessions() {
  try {
    fs.writeFileSync(raceSessionsFile, JSON.stringify(raceSessions, null, 2));
    console.log('DraceSessions saved successfully.');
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

  const race = raceSessions.find((session) => session.id === numericRaceId);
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

module.exports = { // export the functions for use in other modules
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
  setCurrentRace,
  updateRaceMode,
  getCurrentRace,
  markRaceAsCompleted,
  attachSocketIO,
  getNextRace,
  transitionToNextRace,
  assignCarsToDrivers,
  getNextRace,
  transitionToNextRace,
  assignCarsToDrivers,
};
