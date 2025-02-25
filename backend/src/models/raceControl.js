//backend/src/models/raceSessions.js

// const raceSessions = []; // Array to store race sessions
// let currentRace = null;
let ioInstance = null; 

export function attachSocketIO(io) {
  ioInstance = io;
}

export function emitEvent(eventName, data) {
    if (ioInstance) {
      ioInstance.emit(eventName, data); 
    }
  }

  export default function raceControl() {
    console.log("Race Control Initialized");
  }  