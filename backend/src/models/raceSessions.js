//backend/src/models/raceSessions.js
/*manage race session data,
adding, editing, deleting, retrieving sessions */

import fs from 'fs'; 
import { fileURLToPath } from "url";
import path from 'path';

const __filename = fileURLToPath(import.meta.url);//Converts the import.meta.url to a file path
const __dirname = path.dirname(__filename); //Extracts the directory name (equivalent to __dirname in CommonJS).
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

import { initSocket, getSocketInstance } from '../sockets/socketServer.js';
export let raceSessions = []; // Array to store race sessions
let currentRace = null;
let lastSavedState = "";
//let ioInstance = null; 

function attachSocketIO(ioInstance) {
  initSocket(ioInstance);
  console.log("WebSocket attached to Race Sessions via initSocket");
/*   if (!ioInstance) {
    ioInstance = ioInstance;
    console.log("WebSocket attached to Race Sessions");
  } else {
    console.warn("WebSocket instance already attached.");
  } */
}

function emitEvent(eventName, data) {
  const ioInstance = getSocketInstance();
  if (ioInstance) {
    ioInstance.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`, data);
  } else {
    console.warn("Socket instance is not available");
  } 
} 

setTimeout(() => {
  emitEvent('nextRaceUpdate', { message: "Test event triggered manually" });
}, 5000);

/* function validateUniqueDriverNames(driver) { // validate unique driver names
  driver = driver.map(driver => driver.name);
  const uniqueName = new Set(driver);
  if (driver.length !== uniqueName.size) {
    throw new Error('Driver names must be unique within a race session.');
  }
} */
function loadRaceSessions() {
  try {
    if (fs.existsSync(raceSessionsFile)) {
      const data = fs.readFileSync(raceSessionsFile, 'utf8');
      raceSessions = JSON.parse(data);
      
      // Reset all races to pending unless they're finished
      raceSessions = raceSessions.map(session => ({
        ...session,
        status: session.status === 'finished' ? 'finished' : 'pending'
      }));
      
     //console.log('Loaded race sessions:', raceSessions);
      saveRaceSessions(raceSessions);
      return raceSessions;
    }
    return [];
  } catch (error) {
    console.error('Error loading race sessions:', error);
    return [];
  }
}

function getPendingRaces() {
  return raceSessions.filter(race => race.status === 'pending');
}

function updateRaceStatus(raceId, status) {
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
        //console.log('Available races after finish:', nextAvailableRaces);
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

function resetRaceStatuses() {
  raceSessions = raceSessions.map(race => ({
    ...race,
    status: 'pending'
  }));
  saveRaceSessions(raceSessions);
  return raceSessions;
}

function getRaceById(raceId) {
  return raceSessions.find(race => race.id === Number(raceId)) || null;
}

function saveRaceSessions(sessions) {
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

function getAllRaceSessions() {
 // console.log("Returning all races from memory:", raceSessions);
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

function addRaceSession(sessionName) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());  
 
  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName,
    cars: [],
    //assigments: [ { carNumber, driver }],  
    status: 'pending',
  };

  raceSessions.push(newSession); // add the new session to the array
  //emitEvent('raceAdded', newSession);
  saveRaceSessions(raceSessions);
  return newSession;
}  

function deleteRaceSession(raceId) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const index = raceSessions.findIndex((session) => session.id === Number(raceId)); // find the index of the session
  if (index === -1) return null; // if the session is not found

  const [deleted] = raceSessions.splice(index, 1);
  saveRaceSessions(raceSessions);

  emitEvent('raceDeleted', { id: deleted.id });  
  return deleted;
}

function editRaceSession(raceId, updated) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); // reload race sessions from file
  const session = raceSessions.find((session) => session.id === Number(raceId)); // find the session by ID
  if (!session) return  { error: `Race session ${raceId} not found` };

  if (['started', 'completed'].includes(session.status)) { // prevent edits for active or completed sessions
    return { error: `Race session ${raceId} cannot be edited as it is ${session.status}.` };
    }
    const { sessionName, status } = updated;
    if (typeof updated.sessionName === 'string') {
      session.sessionName = updated.sessionName;
    }
    if (typeof updated.status === 'string') {
      session.status = updated.status;
    } 
  //another option instead of Object.assign
   Object.assign(session, updated); // merge updates into the session
   saveRaceSessions(raceSessions);
   emitEvent('raceUpdated', session);
   return session;
  }

// add/edit cars to race (bulk-assign)
function assignCarsToDrivers(raceId, assignments) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', raceSessions.map((s) => s.id));
    return { error: `Race ${raceId} not found.` };
  }
  if (!session.cars) {session.cars = [];}
   for (const { carNumber, driver } of assignments) { 
    if (session.cars.length >= 8) {
    return { error: 'Cannot add more than 8 cars.' };
  }
  //updated assignments = [ { carNumber, driverName }, ... ]
  //assignments.forEach(({ carNumber, driver }) => {
     
    if (!carNumber || !driver) {
      console.warn('Skipping invalid assignment: missing carNumber', { carNumber, driver });
      return;
    }
    if (session.cars.some(c => c.number === carNumber)) {
      return { error: 'Car #${carNumber} already exists.' };
    }
    if (session.cars.some(c => c.driver === driver)) {
      console.warn(`Driver ${driver} is already assigned!`);
    }
    let car = session.cars.find((c) => c.number === carNumber);
    if (!car) {
      //if no add car to the session
      car = { number: carNumber, driver: '' };
    session.cars.push({ number: carNumber, driver });
    }
  }
  saveRaceSessions(raceSessions); 
  console.log('Updated race session:', JSON.stringify(session, null, 2));
  emitEvent('raceUpdated', session);
  return session;
}

function setCurrentRace(raceId, mode = 'Safe') {
  const session = raceSessions.find((session) => Number(session.id) === Number(raceId));
  if (!session) return null;

  console.log('Setting current race:', raceId, 'Initial Status:', session.status);
  session.status = 'started';

  currentRace = { 
    ...session,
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

function updateRaceMode(mode) {
  const validModes = ['Safe', 'Hazard', 'Danger', 'Finish'];
  if (!validModes.includes(mode)) {
    console.error(`Invalid race mode: ${mode}`);
    return { error: 'Invalid race mode' };
  }
  
  console.log(`Updating race mode to: ${mode}`);
  return { mode };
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
  currentRace[raceIndex].isRunning = false; 
  currentRace[raceIndex].endTime = new Date().toISOString(); // log the end time
  currentRace[raceIndex].status = 'completed'; // mark the race as completed
  }
  emitEvent('raceCompleted', currentRace); // emit the event to all connected clients
  const completedRace = currentRace.id; // save the completed race
  saveRaceSessions(raceSessions); 
  //emitEvent('raceCompleted', completedRace);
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
  const pendingRaces = raceSessions.filter(race => race.status === 'pending');
  //console.log('Available pending races:', pendingRaces);
  return pendingRaces[0] || null;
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
  nextRace.status = 'started';
  emitEvent('nextRaceActivated', currentRace);//currentRace
  saveRaceSessions(raceSessions);
  return nextRace;//currentRace
}

// function getAllRaceSessions() {
//   try {
//       console.log("Reading race data from:", raceSessionsFile);
//       const data = fs.readFileSync(raceSessionsFile, "utf-8");
//       const parsed = JSON.parse(data);
//       console.log("Parsed race data:", Array.isArray(parsed) ? "Array" : typeof parsed, parsed.length ? `(${parsed.length} entries)` : '');
//       return parsed;
//   } catch (error) {
//       console.error("Error reading race data:", error);
//       return [];
//   }
// }

function saveRaceData(raceData) {
  try {
      fs.writeFileSync(raceSessionsFile, JSON.stringify(raceData, null, 2));
      console.log("Race data saved.");
  } catch (error) {
      console.error("Error saving race data:", error);
  }
}
  
  export  {
  loadRaceSessions,
  saveRaceSessions,
  addRaceSession, 
  deleteRaceSession,
  editRaceSession,
  setCurrentRace,
  updateRaceMode,
  getCurrentRace,
  updateRaceStatus,
  markRaceAsCompleted,
  getNextRace,
  transitionToNextRace,
  assignCarsToDrivers,
  attachSocketIO,
  saveRaceData,
  getRaceById,
  getAllRaceSessions,
  getPendingRaces,
  resetRaceStatuses,
};

