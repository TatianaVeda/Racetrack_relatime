// backend/src/models/leaderboard.js

let leaderboard = {
    laps: [], // array of lap entries
};
  
let ioInstance = null;
const fs = require("fs");
const path = require("path");
const leaderboardFile = path.resolve(__dirname, "../../data/leaderboard.json");

function attachSocketIO(io) {
    ioInstance = io;
}
  
function emitEvent(eventName, data) {
    if (ioInstance) {
      ioInstance.emit(eventName, data);
  } else {
    console.error("ioInstance is null! Event not emitted.");
  }
}

function loadLeaderboard() {
  if (fs.existsSync(leaderboardFile)) { // check if file exists
      try {
          const data = fs.readFileSync(leaderboardFile, "utf-8"); // read file contents as string
          leaderboard.laps = JSON.parse(data); // parse JSON string to object
      } catch (err) {
          console.error("Error reading leaderboard.json:", err.message);
      }
  }
}

function saveLeaderboard() {
  try {
      fs.writeFileSync(leaderboardFile, JSON.stringify(leaderboard.laps, null, 2));
  } catch (err) {
      console.error("Error saving leaderboard.json:", err.message);
  }
}

loadLeaderboard();

function resetLeaderboard() {
  leaderboard.laps = []; 
  emitEvent("leaderboardUpdated", leaderboard.laps);
  console.log("Leaderboard Reset:", leaderboard.laps);
  return leaderboard;
}

function updateLeaderboard(driver, car, lapTime) {
  console.log(`Updating Leaderboard:`, { driver, car, lapTime });
  const now = Date.now();
  const DUPLICATE_LAP_INTERVAL = 5000;

  let entry = leaderboard.laps.find(lap => lap.driver === driver && lap.car === car);

  if (entry) {      
      if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { // check if this lap is a duplicate
          console.warn(`⚠️ Duplicate lap detected within 5 seconds. Ignoring.`);
          return;
      }
      
      entry.lastLapTimestamp = now;
      entry.lapTimes.push(lapTime);
      entry.fastestLap = Math.min(entry.fastestLap, lapTime);
      entry.currentLap += 1;
    } else {
      entry = {
        driver,
        car,
        lapTimes: [lapTime],
        fastestLap: lapTime,
        currentLap: 1,
        lastLapTimestamp: now,
      };
      leaderboard.laps.push(entry);
    }

    saveLeaderboard();
    emitEvent('leaderboardUpdated', getLeaderboard());
  }
  
  function getLeaderboard() {
    return leaderboard.laps.map((entry) => ({ // map the leaderboard entries
      driver: entry.driver,
      car: entry.car,
      fastestLap: entry.fastestLap,
      currentLap: entry.currentLap,
    }));
  } 
module.exports = {
    saveLeaderboard,
    loadLeaderboard,
    leaderboard,
    updateLeaderboard,  
    resetLeaderboard,
    getLeaderboard,
    emitEvent,
    attachSocketIO,
};  
