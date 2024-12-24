//raceSessions.js

/*manage race session data,
adding, editing, deleting, retrieving sessions */

const raceSessions = []; // Array to store race sessions

function addRaceSession(sessionName, drivers) {
  const newSession = { // create a new session object
    id: raceSessions.length + 1, // generate a unique ID
    sessionName, 
    drivers, // array of drivers names
  };
  raceSessions.push(newSession); // add the new session to the array
  return newSession; 
}

function getAllRaceSessions() { 
  return raceSessions;
}

function deleteRaceSession(id) {
  const index = raceSessions.findIndex((session) => session.id === id); // find the index of the session
  if (index !== -1) { // if the session is found
    return raceSessions.splice(index, 1)[0]; // remove the session and return it
  }
  return null; // if the session is not found
}

function editRaceSession(id, updates) {
  const session = raceSessions.find((session) => session.id === id); // find the session by ID
  if (!session) return null; 

  Object.assign(session, updates); // merge updates into the session
  return session;
}

module.exports = { // export the functions for use in other modules
  addRaceSession, 
  getAllRaceSessions, 
  deleteRaceSession,
  editRaceSession,
};
