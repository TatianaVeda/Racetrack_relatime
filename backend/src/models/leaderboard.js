// src/models/leaderboard.js

let ioInstance = null; 

function attachSocketIO(io) {
  ioInstance = io;
}


function emitLeaderboardUpdate(data) {
  if (ioInstance) {
    ioInstance.emit('leaderboardUpdate', data); 
  }
}

function resetLeaderboard() {
    
  }
  
  function addLap(driver, car, lapTime) {
    
  }
  
  function getLeaderboard() {
    
  }
  

module.exports = {
  attachSocketIO,
  emitLeaderboardUpdate, 
  resetLeaderboard,
  addLap,
  getLeaderboard,
};