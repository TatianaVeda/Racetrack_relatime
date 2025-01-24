//raceSessions.js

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
  // Normalize drivers array
  const normalizedDrivers = drivers.map((driver) => 
    typeof driver === "string" 
      ? { name: driver, car: null } // Convert strings to objects with default car value
      : { name: driver.name, car: driver.car || null } // Ensure objects have car key
  );

  // Check for duplicate car assignments
  const assignedCars = normalizedDrivers
    .filter((driver) => driver.car !== null) // Only include drivers with assigned cars
    .map((driver) => driver.car);

  if (new Set(assignedCars).size !== assignedCars.length) {
    throw new Error('Duplicate car assignments are not allowed.');
  }

  // Create new session
  const newSession = {
    id: raceSessions.length + 1, // Generate a unique ID
    sessionName,
    drivers: normalizedDrivers, // Use normalized drivers
    status: 'pending',
  };

  raceSessions.push(newSession);
  emitEvent('raceAdded', newSession);
  saveRaceSessions(); // Persist sessions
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
  console.log('DEBUG: Loading race sessions...');
  if (!fs.existsSync(raceSessionsFile)) {
    console.error(`DEBUG: File not found: ${raceSessionsFile}`);
    return [];
  }

  try {
    const data = fs.readFileSync(raceSessionsFile, 'utf-8');
    console.log('DEBUG: Raw file content:', data);

    const parsedData = JSON.parse(data);
    console.log('DEBUG: Parsed race sessions:', parsedData);

    return parsedData.map((session) => ({
      ...session,
      id: Number(session.id), // Ensure numeric IDs
    }));
  } catch (err) {
    console.error('DEBUG: Error loading raceSessions.json:', err.message);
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
  console.log('DEBUG: Assigning cars. Received raceId:', raceId);

  const numericRaceId = Number(raceId);
  if (isNaN(numericRaceId)) {
    console.error('DEBUG: Invalid raceId:', raceId);
    return { error: 'Race ID must be a valid number.' };
  }

  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  console.log('DEBUG: Loaded raceSessions:', raceSessions);

  const race = raceSessions.find((session) => session.id === numericRaceId);
  if (!race) {
    console.error('DEBUG: Race ID not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race session with ID ${numericRaceId} not found.` };
  }

  console.log('DEBUG: Found race:', race);

  assignments.forEach(({ driver, car }) => {
    const driverEntry = race.drivers.find((d) => d.name === driver);
    if (!driverEntry) {
      console.warn(`DEBUG: Driver ${driver} not found in race ID ${numericRaceId}`);
      return;
    }
    driverEntry.car = car;
    console.log(`DEBUG: Assigned car ${car} to driver ${driver}`);
  });

  saveRaceSessions();
  console.log('DEBUG: Updated raceSessions saved.');

  return race;
}

function recordLapTime(raceId, driverName, lapTime) {
}

module.exports = {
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
};
