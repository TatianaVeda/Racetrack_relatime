// backend/src/models/leaderboard.js
import {
  attachSocketIO
 } from '../models/raceSessions.js';

let leaderboard = []; /* {
    laps: [], // array of lap entries
}; */
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url); //Converts the import.meta.url to a file path.
const __dirname = path.dirname(__filename); //Extracts the directory name (equivalent to __dirname in CommonJS).

const leaderboardFile = path.resolve(__dirname, '../../data/raceSessions.json'); //Resolves the correct path to raceSessions.json.

 let ioInstance = null;
/* function attachSocketIO(io) {
    ioInstance = io;
}  */  
function emitEvent(eventName, data) {
    if (ioInstance) ioInstance.emit(eventName, data);
    else console.error("ioInstance is null! Event not emitted.");
} 
if (!Array.isArray(leaderboard)) {
  console.error("Leaderboard is not an array. Resetting...");
  leaderboard = [];
}
function loadLeaderboard() {
  if (fs.existsSync(leaderboardFile)) { // check if file exists
      try {
          const data = fs.readFileSync(leaderboardFile, "utf-8"); // read file contents as string
          leaderboard = JSON.parse(data); // parse JSON string to object
      } catch (err) {
          console.error("Error reading leaderboard.json:", err.message);
      }
  }
}
 function saveLeaderboard() {
  console.log(`💾 Saving Leaderboard:`, JSON.stringify(leaderboard, null, 2));
  try {
      fs.writeFileSync(leaderboardFile, JSON.stringify(leaderboard, null, 2));
      console.log(`✅ Leaderboard saved successfully!`);
    } catch (err) {
      console.error("Error saving leaderboard.json:", err.message);
  }
}
loadLeaderboard();

function resetLeaderboard() {
    //leaderboard = { laps: [] };
    //emitEvent('leaderboardReset', leaderboard);    
    //return leaderboard;
    leaderboard = [];
    console.log("Leaderboard reset.");
    saveLeaderboard();
    try {
      fs.writeFileSync(leaderboardFile, JSON.stringify([], null, 2)); // 🔥 Clear leaderboard.json
      console.log("✅ Leaderboard reset and saved to file.");
    } catch (err) {
      console.error("❌ Error resetting leaderboard.json:", err.message);
    }
    emitEvent("leaderboardUpdated", leaderboard);
    console.log("Leaderboard Reset:", leaderboard);
}
  
function addLap(raceId, driver, car, lapTime) {
  const entry = leaderboard.laps.find((lap) =>lap.car === car && lap.driver === driver  );
    
    if (entry) {
      entry.lapTimes.push(lapTime);
      entry.fastestLap = Math.min(entry.fastestLap, lapTime);
      entry.currentLap += 1;
    } else {
      leaderboard.laps.push({
        car,
        driver,
        lapTimes: [lapTime],
        fastestLap: lapTime,
        currentLap: 1,
      });
    }
    leaderboard.laps.sort((a, b) => a.fastestLap - b.fastestLap); // sort by fastest lap
    emitEvent('leaderboardUpdated', leaderboard);

  return entry;
  }
function updateLeaderboard(car, driver, lapTime) {
    console.log(`Updating Leaderboard:`, { car, driver, lapTime });
    
    if (!Array.isArray(leaderboard)) {
      console.error("Leaderboard is not an array. Resetting...");
      leaderboard = [];
    }
    console.log(`📌 Current Leaderboard (Before Update):`, JSON.stringify(leaderboard, null, 2));
  
    const now = Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000;
  
    let entry = leaderboard.find(lap => lap.car === car && lap.driver === driver);
  
    if (entry) {   
      console.log(`🔄 Updating existing entry for ${driver} in ${car}`);   
      if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { // check if this lap is a duplicate
        console.warn(`Duplicate lap detected. Ignoring.`);
          return;
      }        
        entry.lastLapTimestamp = now;
        entry.lapTimes.push(lapTime);
        entry.fastestLap = Math.min(entry.fastestLap, lapTime);
        entry.currentLap += 1;
    } else {
        console.log(`➕ Adding NEW driver ${driver} with ${car} to the leaderboard.`);
      entry = {
          car,
          driver,
          lapTimes: [lapTime],
          fastestLap: lapTime,
          currentLap: 1,
          lastLapTimestamp: now,
        };
      leaderboard.push(entry);
    }
    leaderboard.sort((a, b) => a.fastestLap - b.fastestLap);
    console.log(`✅ Leaderboard (After Update):`, JSON.stringify(leaderboard, null, 2));
    saveLeaderboard();
    emitEvent('leaderboardUpdated', getLeaderboard());
  }

  function getLeaderboard() {
    console.log(`📢 Fetching Leaderboard...`);
  console.log(`📌 Raw Leaderboard:`, JSON.stringify(leaderboard, null, 2));
 /*  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array! Resetting...");
    leaderboard = [];
  } */
  const filtered = leaderboard
        .filter(entry => entry.fastestLap !== undefined) // Avoid undefined values
        .sort((a, b) => Number(a.fastestLap) - Number(b.fastestLap)); // Sort by fastest lap time

    console.log(`🎯 Filtered Leaderboard:`, JSON.stringify(filtered, null, 2));
    return filtered;
   /*  return leaderboard.laps.map((entry) => ({ // map the leaderboard entries
      car: entry.car,
      driver: entry.driver,
      fastestLap: entry.fastestLap,
      currentLap: entry.currentLap,
    })); */
  } 
export {
    resetLeaderboard,
    getLeaderboard,
    attachSocketIO,
    saveLeaderboard,
    updateLeaderboard,
    loadLeaderboard,
    addLap
    };  
