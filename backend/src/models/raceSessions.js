//backend/src/models/raceSessions.js

/*manage race session data,
adding, editing, deleting, retrieving sessions */

const fs = require('fs'); 
const path = require('path');
<<<<<<< HEAD
=======

>>>>>>> origin/main
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

const raceSessions = []; // Array to store race sessions
let currentRace = null;
<<<<<<< HEAD
let ioInstance = null; 
=======
let ioInstance = null;
>>>>>>> origin/main

function attachSocketIO(io) {
  ioInstance = io;
}

function emitEvent(eventName, data) {
  if (ioInstance) ioInstance.emit(eventName, data);
}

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

  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName,
    drivers, // array of drivers names
    status: 'pending',
  };

<<<<<<< HEAD
  raceSessions.push(newSession); // add the new session to the array
  emitEvent('raceAdded', newSession);
  saveRaceSessions();
  return newSession;
}  
=======
  raceSessions.push(newSession);
  emitEvent('raceAdded', newSession);
  saveRaceSessions();
  return newSession;
}
>>>>>>> origin/main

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
<<<<<<< HEAD
  if (!session) return  { error: `Race session ${id} not found` };
=======
  if (!session) return { error: `Race session ${id} not found` };
>>>>>>> origin/main

  if (['active', 'completed'].includes(session.status)) { // prevent edits for active or completed sessions
    return { error: `Race session ${id} cannot be edited as it is ${session.status}.` };
  }
  
  if (updates.drivers) { // if the drivers are being updated
    validateUniqueDriverNames(updates.drivers); // validate the unique driver names
  }

  Object.assign(session, updates); // merge updates into the session
  emitEvent('raceUpdated', session);
  saveRaceSessions();
  return session;
}

<<<<<<< HEAD
function setCurrentRace(raceId, mode = 'Safe') {
  const race = raceSessions.find((session) => session.id === raceId);
  if (!race) return null;

  console.log('Setting current race:', raceId, 'Initial Status:', race.status);
  race.status = 'active';

  currentRace = { 
    ...race,
    mode, // default mode is 'safe'
    timer: 600, // default timer, 10 mins
    startTime: new Date().toISOString(), // logging the start time
    endTime: null, // set the end time later
    isRunning: true, // race is now active
  };

  saveRaceSessions(); 
  emitEvent('currentRaceUpdated', currentRace);
  return currentRace;
=======
function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; // valid race modes
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' }; // if the mode is not valid

  currentRace.mode = mode; 
  emitEvent('raceModeUpdate', { mode }); // emit the event to all connected clients
  return currentRace; 
>>>>>>> origin/main
}

function getCurrentRace() {
  return currentRace;
}

function markRaceAsCompleted() {
  if (!currentRace) return { error: 'No active race to complete.' };

  console.log('Marking race as completed:', currentRace.id);
  currentRace.isRunning = false; 
  currentRace.endTime = new Date().toISOString(); // log the end time
  currentRace.status = 'completed'; // mark the race as completed

  emitEvent('raceCompleted', currentRace); // emit the event to all connected clients
  const completedRace = currentRace; // save the completed race
  saveRaceSessions(); 
  emitEvent('raceCompleted', completedRace);
  currentRace = null; // reset the current race
  return completedRace; 
}
<<<<<<< HEAD
function updateRaceMode(mode) {
  if (!currentRace) return { error: 'No active race to update.' }; 

  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish']; // valid race modes
  if (!validModes.includes(mode)) return { error: 'Invalid race mode.' }; // if the mode is not valid

  currentRace.mode = mode;
  emitEvent('raceModeUpdate', { mode });  // emit the event to all connected clients
  return currentRace;
}

function getNextRace() {
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  if (!nextRace) return null;

  const driverNames = nextRace.drivers.map((d) => d.name);
=======

function getNextRace() { 
  const nextRace = raceSessions.find((session) => session.status === 'pending');
  if (!nextRace) return null;

  const driverNames = nextRace.drivers; // unique drivers names
>>>>>>> origin/main
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    console.error('Duplicate driver names detected in next race.');
    return { error: 'Duplicate driver names are not allowed.' };
  }

  return nextRace;
}

<<<<<<< HEAD
=======
function setCurrentRace(raceId, mode = 'Safe') {
  const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!race) return null;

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

>>>>>>> origin/main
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
<<<<<<< HEAD
    console.log('DraceSessions saved successfully.');
=======
    console.log('RaceSessions saved successfully.');
>>>>>>> origin/main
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

<<<<<<< HEAD
  const race = raceSessions.find((session) => session.id === numericRaceId);
=======
  const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
>>>>>>> origin/main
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

<<<<<<< HEAD
module.exports = { // export the functions for use in other modules
  raceSessions,
  loadRaceSessions,
  saveRaceSessions,
  addRaceSession, 
  getAllRaceSessions, 
=======
module.exports = {
  raceSessions,
  loadRaceSessions,
  saveRaceSessions,
  addRaceSession,
  getAllRaceSessions,
>>>>>>> origin/main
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
<<<<<<< HEAD
  };
=======
};
>>>>>>> origin/main
