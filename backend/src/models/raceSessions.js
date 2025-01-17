//backend/src/models/raceSessions.js

/*manage race session data,
adding, editing, deleting, retrieving sessions */

const raceSessions = [];
let currentRace = null; //manage the active race state
let ioInstance = null; 

function attachSocketIO(io) {
  ioInstance = io;
}

function emitEvent(eventName, data) { // emit an event to all connected clients
  if (ioInstance) ioInstance.emit(eventName, data); // if the socket.io instance is available
}

function addRaceSession(sessionName, drivers) {
  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName, 
    drivers, // array of drivers names
    status: 'pending',
  };
  raceSessions.push(newSession); // add the new session to the array
  
  emitEvent('raceAdded', newSession); // emit the event to all connected clients
  return newSession; 
}

function getAllRaceSessions() { 
  return raceSessions;
}

function deleteRaceSession(id) {
  const index = raceSessions.findIndex(session => session.id === id); // find the index of the session
  if (index === -1) return null; // if the session is not found
  
  const [deletedSession] = raceSessions.splice(index, 1);

  emitEvent('raceDeleted', { id: deletedSession.id });
  return deletedSession;
}

function editRaceSession(id, updates) {
  const session = raceSessions.find((session) => session.id === id); // find the session by ID
  if (!session) return null; 

  Object.assign(session, updates); // merge updates into the session
  emitEvent('raceUpdated', session);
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

function getNextRace() { //adding next race logic bellow
  return raceSessions.find((session) => session.status === 'pending') || null;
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

module.exports = { // export the functions for use in other modules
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
};
