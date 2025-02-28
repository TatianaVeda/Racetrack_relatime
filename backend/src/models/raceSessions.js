//backend/src/models/raceSessions.js
/*manage race session data,
adding, editing, deleting, retrieving sessions */

import fs from 'fs'; 
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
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

/* function validateUniqueDriverNames(driver) { // validate unique driver names
  driver = driver.map(driver => driver.name);
  const uniqueName = new Set(driver);
  if (driver.length !== uniqueName.size) {
    throw new Error('Driver names must be unique within a race session.');
  }
} */
function loadRaceSessions() {
  if (!fs.existsSync(raceSessionsFile)) {
    console.warn('raceSessions.json not found, returning empty array.');
    return [];
  }    
    try {
      const data = fs.readFileSync(raceSessionsFile, 'utf-8');
      const sessions = JSON.parse(data);
        /* sessions.forEach((session) => {
        if (typeof session.id !== 'number') {
          console.error(`Non-numeric ID found: ${session.id}`);
        }
      }); */
      return sessions.map((session) => ({
        ...session,
        id: Number(session.id),
      }));
    } catch (err) {
      console.error('Error parsing raceSessions.json:', err.message);
      return [];
    }
  } 

function saveRaceSessions() {
  try {
    fs.writeFileSync(raceSessionsFile, JSON.stringify(raceSessions, null, 2));
    console.log('RaceSessions saved successfully.');
  } catch (err) {
    console.error('Error saving raceSessions.json:', err.message);
  }
}
//raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); 
function getAllRaceSessions() {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  return raceSessions;
}

function addRaceSession(sessionName = '') {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());  
  //validateUniqueDriverNames(drivers);

   /*   const assignedCars = drivers
    .filter((driver) => driver.car !== null)
    .map((driver) => driver.car);

  if (new Set(assignedCars).size !== assignedCars.length) {
    throw new Error('Duplicate car assignments are not allowed.');
  } */

  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName,
    cars: [],
    //assigments: [ { carNumber, driver }],  
    status: 'pending',
  };

  raceSessions.push(newSession); // add the new session to the array
  saveRaceSessions();
  emitEvent('raceAdded', newSession);  
  return newSession;
}  

function deleteRaceSession(raceId) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const index = raceSessions.findIndex((session) => session.id === Number(raceId)); // find the index of the session
  if (index === -1) return null; // if the session is not found

  const [deleted] = raceSessions.splice(index, 1);
  saveRaceSessions();

  emitEvent('raceDeleted', { id: deleted.id });  
  return deleted;
}

function editRaceSession(raceId, updates) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); // reload race sessions from file

  const session = raceSessions.find((session) => session.id === Number(raceId)); // find the session by ID
  if (!session) return  { error: `Race session ${raceId} not found` };

  if (['active', 'completed'].includes(session.status)) { // prevent edits for active or completed sessions
    return { error: `Race session ${raceId} cannot be edited as it is ${session.status}.` };
  }
   /*  if (updates.drivers) { // if the drivers are being updated
    validateUniqueDriverNames(updates.drivers); // validate the unique driver names
  } */
    //const { sessionName, status } = updates;
    if (typeof updates.sessionName === 'string') {
      session.sessionName = updates.sessionName;
    }
    if (typeof updates.status === 'string') {
      session.status = updates.status;
    } 
    
    //another option instead of Object.assign
   //Object.assign(session, updates); // merge updates into the session
   saveRaceSessions();
   emitEvent('raceUpdated', session);
   return session;
}
// add/edit cars to race (bulk-assign)
function assignCarsToDrivers(raceId, assignments) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  /* console.log('Received raceId:', raceId, 'Type:', typeof raceId);
  const numericRaceId = Number(raceId);
  if (isNaN(numericRaceId)) {
    console.error('Invalid raceId received:', raceId);
    return { error: 'Invalid raceId. Must be a number.' };
  } */
  /* raceSessions.length = 0;
  raceSessions.push(...loadRaceSessions());
  console.log('Reloaded raceSessions:', JSON.stringify(raceSessions, null, 2)); */
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race with ID ${raceId} not found.` };
  }

  if (!session.cars) {
    session.cars = [];
  }
  
  // assignments = [ { carNumber, driverName }, ... ]
  assignments.forEach(({ carNumber, driver }) => {
    if (!carNumber || !driver) {
      console.warn('Skipping invalid assignment: missing carNumber', { carNumber, driver });
      return;
    }
    let car = session.cars.find((c) => c.number === carNumber);
    if (!car) {
      car = { number: carNumber, driver: '' };
      session.cars.push(car);
    }
    car.driver = driver;
  });
 /*  assignments.forEach(({ driver, car }) => {
    const driverEntry = race.drivers.find((d) => d.name === driver);
    if (!driverEntry) {
      console.warn(`Driver ${driver} not found in race session ${numericRaceId}`);
      return;
    }
    driverEntry.car = car;
    console.log(`Assigned car ${car} to driver ${driver}`);
  }); */

  saveRaceSessions(); 
  console.log('Updated race session:', JSON.stringify(session, null, 2));
  emitEvent('raceUpdated', session);
  return session;
}

 function addCarToRace(raceId, carNumber, driverName='') {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const session = raceSessions.find(s => s.id === Number(raceId));
  if (!session) return { error: `Race ${raceId} not found` };

  if (!session.cars) session.cars = [];
  if (session.cars.length >= 8) {
    return { error: 'Cannot add more than 8 cars.' };
  }
  const newCar = { number: carNumber, driver: driverName };
  session.cars.push(newCar);

  saveRaceSessions();
  emitEvent('raceUpdated', session);
  return session;
}
 function setCurrentRace(raceId, mode = 'Safe') {
  const session = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!session) return null;

  console.log('Setting current race:', raceId, 'Initial Status:', session.status);
  session.status = 'active';

  currentRace = { 
    ...session,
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
  currentRace.isRunning = false; 
  currentRace.endTime = new Date().toISOString(); // log the end time
  currentRace.status = 'completed'; // mark the race as completed

  //emitEvent('raceCompleted', currentRace); // emit the event to all connected clients
  const completedRace = currentRace; // save the completed race
  saveRaceSessions(); 
  emitEvent('raceCompleted', completedRace);
  currentRace = null; // reset the current race
  return completedRace; 
} 
  //point to drivers.map just in case //const driverNames = nextRace.drivers.map((d) => d.name);
  /*   const driverNames = nextRace.drivers; // unique drivers names
  const uniqueNames = new Set(driverNames);
  if (driverNames.length !== uniqueNames.size) {
    console.error('Duplicate driver names detected in next race.');
    return { error: 'Duplicate driver names are not allowed.' };
  } */

    function getNextRace() { 
      raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
      const nextRace = raceSessions.find((session) => session.status === 'pending');
      return nextRace || null;
      //if (!nextRace) return null;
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
  emitEvent('nextRaceActivated', nextRace);//currentRace
  return nextRace;//currentRace
}
 export { // export the functions for use in other modules
  //raceSessions,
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
  addCarToRace,
  attachSocketIO,
 };
