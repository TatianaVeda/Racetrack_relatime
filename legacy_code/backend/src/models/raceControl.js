//backend/src/models/raceSessions.js

const raceSessions = []; // Array to store race sessions
let currentRace = null;
let ioInstance = null; 

function attachSocketIO(io) {
  ioInstance = io;
}

function emitEvent(eventName, data) {
    if (ioInstance) {
      ioInstance.emit(eventName, data); 
    }
  }

//emitEvent('raceUpdated', race);

module.exports = {
    attachSocketIO,
    emitEvent
  };