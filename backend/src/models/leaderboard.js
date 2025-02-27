// backend/src/models/leaderboard.js
import {
  attachSocketIO,
  currentRace,
  raceSessions,
  emitEvent,
} from '../models/raceSessions.js';

let leaderboard = {
    laps: [], // array of lap entries
};
  
/*  let ioInstance = null;
function attachSocketIO(io) {
    ioInstance = io;
}   
function emitEvent(eventName, data) {
    if (ioInstance) ioInstance.emit(eventName, data);
} */

function resetLeaderboard() {
    leaderboard = { laps: [] };
    emitEvent('leaderboardReset', leaderboard);    
    return leaderboard;
}
  
function addLap(driver, car, lapTime) {
  const entry = leaderboard.laps.find((lap) => lap.driver === driver && lap.car === car);
    
    if (entry) {
      entry.lapTimes.push(lapTime);
      entry.fastestLap = Math.min(entry.fastestLap, lapTime);
      entry.currentLap += 1;
    } else {
      leaderboard.laps.push({
        driver,
        car,
        lapTimes: [lapTime],
        fastestLap: lapTime,
        currentLap: 1,
      });
    }
    leaderboard.laps.sort((a, b) => a.fastestLap - b.fastestLap); // sort by fastest lap
    emitEvent('leaderboardUpdated', leaderboard);

  return entry;
  }
  
  function getLeaderboard() {
    return leaderboard.laps.map((entry) => ({ // map the leaderboard entries
      driver: entry.driver,
      car: entry.car,
      fastestLap: entry.fastestLap,
      currentLap: entry.currentLap,
    }));
  } 
export {
    resetLeaderboard,
    addLap,
    getLeaderboard,
    attachSocketIO,
    emitEvent,   
    };  
