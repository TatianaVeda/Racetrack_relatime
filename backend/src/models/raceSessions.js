//backend/src/models/raceSessions.js
/*manage race session data,
adding, editing, deleting, retrieving sessions */

import fs from 'fs'; 
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);//Converts the import.meta.url to a file path
const __dirname = path.dirname(__filename); //Extracts the directory name (equivalent to __dirname in CommonJS).
const raceSessionsFile = path.resolve(__dirname, '../../data/raceSessions.json'); 

import { initSocket, getSocketInstance } from '../sockets/socketServer.js';
export let raceSessions = []; // Array to store race sessions
export let currentRace = null;
export let nextRace = null; //
export let flagMode = null;
let ioInstance = null; 


function attachSocketIO(ioInstance) {
  initSocket(ioInstance);
  if (!ioInstance) {
    ioInstance = io;
    console.log("WebSocket attached to Race Sessions");
  } else {
    console.warn("WebSocket instance already attached.");
  } 
}

function emitEvent(eventName, data) {
  const ioInstance = getSocketInstance();
  if (ioInstance) {
    ioInstance.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`, data);
  } else {
    console.error("ioInstance is null! Event not emitted.");
  } 
} 
/* setTimeout(() => {
  emitEvent('nextRaceUpdate', { message: "Test event triggered manually" });
}, 5000);
 */
function loadRaceSessions() {
  if (!fs.existsSync(raceSessionsFile)) {
    console.warn('raceSessions.json not found, returning empty array.');
    return [];
  }    
    try {
      const data = fs.readFileSync(raceSessionsFile, 'utf-8');
      const state = JSON.parse(data);
      raceSessions.splice(0, raceSessions.length, ...(state.raceSessions || []));
      currentRace = state.currentRace || null;
      nextRace = state.nextRace || null;
      flagMode = state.flagMode || null;
      console.log('RaceSessions loaded successfully.');
      return raceSessions;
        /* sessions.forEach((session) => {
        if (typeof session.id !== 'number') {
          console.error(`Non-numeric ID found: ${session.id}`);
        }
      }); 
      return sessions.map((session) => ({
        ...session,
        id: Number(session.id),
      }));*/
    } catch (err) {
      console.error('Error parsing raceSessions.json:', err.message);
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
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  return raceSessions;
}

function addRaceSession(sessionName) {
  if (typeof sessionName !== 'string') {
    console.error('Invalid sessionName provided:', sessionName);
    return { error: 'Invalid session name.' };
  }
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());  
  const maxId = raceSessions.reduce((max, session) => Math.max(max, session.id), 0);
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
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const index = raceSessions.findIndex((session) => session.id === Number(raceId)); // find the index of the session
  if (index === -1) return null; // if the session is not found

  const [deleted] = raceSessions.splice(index, 1);
  saveRaceSessions();

  emitEvent('raceDeleted', { id: deleted.id });  
  return deleted;
}

function editRaceSession(raceId, updated) {
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); // reload race sessions from file
  const session = raceSessions.find((session) => session.id === Number(raceId)); // find the session by ID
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
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  const session = raceSessions.find((session) => session.id === Number(raceId));
  if (!session) {
    console.error('Race not found. Available IDs:', raceSessions.map((s) => s.id));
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
  const race = raceSessions.find((race) => Number(race.id) === Number(raceId));
  if (!race) {
    console.error(`Race with ID ${raceId} not found.`);
    return null;
  }
  console.log('Setting current race:', raceId, 'Initial Status:', race.status);
  
  race.status = 'active';
  currentRace = { 
    ...race, // Копирование свойств объекта race в новый объект currentRace
    status: 'active',
    mode,
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };
  saveRaceSessions(); 
  emitEvent('currentRaceUpdated', currentRace);
  console.log('Current race set and emitted:', currentRace);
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
  raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
  if (!currentRace) {
    const activeRace = raceSessions.find((race) => race.status === "active");
    if (activeRace) {
      currentRace = { ...activeRace };
      console.log("Active race found:", currentRace);
    } else {
    console.warn("No active race found in raceSessions.");
     const pendingRace = raceSessions.find((race) => race.status === "pending");
    if (pendingRace) {
      currentRace = { ...pendingRace };
      console.log("Pending race set as currentRace:", currentRace);
    } 
   }
 }
/*  if (currentRace && currentRace.status === "completed") {
  const completedRace = raceSessions.find((race) => race.id === currentRace.id);
  if (completedRace) {
    currentRace.endTime = completedRace.endTime;
  } 
}*/
  console.log("Returning current race:", currentRace);
  return currentRace || null;  
}  

function markRaceAsCompleted() {
  if (!currentRace) return { error: "No current race to mark as completed." }; 
  console.log('Marking race as completed:', currentRace.id);
  
  const raceIndex = raceSessions.findIndex(r => r.id === currentRace.id);
  if (raceIndex === -1) {
    console.error(`Race with ID ${currentRace.id} not found in raceSessions.`);
    return { error: 'Race not found in raceSessions.' };
  }   // Update the race in raceSessions
  raceSessions[raceIndex].isRunning = false; 
  raceSessions[raceIndex].endTime = new Date().toISOString(); // log the end time
  raceSessions[raceIndex].status = 'completed'; // mark the race as completed
     
  saveRaceSessions(); // Save the updated state
  const completedRace = raceSessions[raceIndex]; // Get the completed race
  currentRace = null; // Reset the current race
  emitEvent('currentRaceUpdated', null); // Notify clients that currentRace is cleared
  console.log("Race marked as completed:", completedRace);
  return completedRace; 
}
  
function getNextRace() { 
      raceSessions.splice(0, raceSessions.length, ...loadRaceSessions());
      const nextRace = raceSessions.find((session) => session.status === 'pending' && session.id !== currentRace?.id);
      if (!nextRace) {
        console.log("No pending races found.");
      } else {
        console.log("Next race found:", nextRace);
      }
      return nextRace || null;
    } 
  
function transitionToNextRace() {
    const nextRace = getNextRace();
    if (!nextRace) {
      console.log("No next race available.");
      return null;
    }
    /* currentRace = {
    ...nextRace,
    mode: 'Safe',
    timer: 600,
    startTime: new Date().toISOString(),
    endTime: null,
    isRunning: true,
  };
  //nextRace.status = 'active';
  const raceIndex = raceSessions.findIndex((race) => race.id === nextRace.id);
  if (raceIndex !== -1) {
    raceSessions[raceIndex].status = 'active';
    //raceSessions[raceIndex].mode = 'Danger';
  }
  saveRaceSessions(); */
  if (currentRace && currentRace.id === nextRace.id) {
    console.warn("Next race is already the current race.");
    return currentRace;
  }
  currentRace = setCurrentRace(nextRace.id, 'Safe');
  //emitEvent('currentRaceUpdated', currentRace);
  emitEvent('nextRaceActivated', { ...nextRace, source: "transitionToNextRace" });//nextRace
  return currentRace; //nextRace
  }


  // the functions for use in other modules
  
  export  {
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
};

