let leaderboard = { laps: []};

let ioInstance = null;
const fs = require("fs");
const path = require("path");
const leaderboardFile = path.resolve(__dirname, "../../data/leaderboard.json");

function attachSocketIO(io) {
  ioInstance = io;
}

function emitEvent(eventName, data) {
  if (ioInstance) {
      ioInstance.emit(eventName, data); // emit event to all connected clients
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
<<<<<<< HEAD

loadLeaderboard();

function updateLeaderboard(driver, car, lapTime) {
  console.log(`Updating Leaderboard:`, { driver, car, lapTime });

  const now = Date.now();
  const DUPLICATE_LAP_INTERVAL = 5000;

  let entry = leaderboard.laps.find(lap => lap.driver === driver && lap.car === car); // find existing entry

  if (entry) {      
      if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { // check if this lap is a duplicate
          console.warn(`⚠️ Duplicate lap detected within 5 seconds. Ignoring.`);
          return;
      }
      
      entry.lastLapTimestamp = now; // update existing entry
=======
  
function addLap(driver, car, lapTime) {
  const entry = leaderboard.laps.find((lap) => lap.driver === driver && lap.car === car);
    
    if (entry) {
>>>>>>> main
      entry.lapTimes.push(lapTime);
      entry.fastestLap = Math.min(entry.fastestLap, lapTime); // update fastest lap
      entry.currentLap += 1;
  } else {      
      entry = { // create new entry if none exists
          driver,
          car,
          lapTimes: [lapTime],
          fastestLap: lapTime,
          currentLap: 1,
          lastLapTimestamp: now,
      };
      leaderboard.laps.push(entry);
  }

<<<<<<< HEAD
  saveLeaderboard();
  emitEvent("leaderboardUpdated", getLeaderboard());
}

function getLeaderboard() {
  return leaderboard.laps.map((entry) => ({ // return a copy of leaderboard
=======
    leaderboard.laps.sort((a, b) => a.fastestLap - b.fastestLap); // sort by fastest lap
    emitEvent('leaderboardUpdated', leaderboard);

  return entry;
  }
  
  function getLeaderboard() {
    return leaderboard.laps.map((entry) => ({ // map the leaderboard entries
>>>>>>> main
      driver: entry.driver,
      car: entry.car,
      fastestLap: entry.fastestLap,
      currentLap: entry.currentLap,
<<<<<<< HEAD
  }));
}

module.exports = {
  loadLeaderboard,
  leaderboard,  
  updateLeaderboard,
  getLeaderboard,
  emitEvent,
  attachSocketIO,  
};
=======
    }));
  } 
module.exports = {
    resetLeaderboard,
    addLap,
    getLeaderboard,
    attachSocketIO,
};  
>>>>>>> main
