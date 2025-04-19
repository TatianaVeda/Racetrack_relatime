// backend/src/models/leaderboard.js

import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let leaderboard = [];
  
let ioInstance = null;
import { existsSync, readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
const leaderboardFile = resolve(__dirname, "../../data/leaderboard.json");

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
  if (existsSync(leaderboardFile)) { // check if file exists
      try {
          const data = readFileSync(leaderboardFile, "utf-8"); // read file contents as string
          leaderboard = JSON.parse(data); // parse JSON string to object
      } catch (err) {
          console.error("Error reading leaderboard.json:", err.message);
      }
  }
}

function saveLeaderboard() {
  console.log(`💾 Saving Leaderboard:`, JSON.stringify(leaderboard, null, 2));
  try {
      writeFileSync(leaderboardFile, JSON.stringify(leaderboard, null, 2));
      console.log(`✅ Leaderboard saved successfully!`);
    } catch (err) {
      console.error("Error saving leaderboard.json:", err.message);
  }
}

loadLeaderboard();

function resetLeaderboard() {
  leaderboard = [];
  try {
    writeFileSync(leaderboardFile, JSON.stringify([], null, 2)); // 🔥 Clear leaderboard.json
    console.log("✅ Leaderboard reset and saved to file.");
  } catch (err) {
    console.error("❌ Error resetting leaderboard.json:", err.message);
  }
  emitEvent("leaderboardUpdated", leaderboard);
  console.log("Leaderboard Reset:", leaderboard);
}

function updateLeaderboard(driver, car, lapTime) {
  console.log(`Updating Leaderboard:`, { driver, car, lapTime });
  
  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array. Resetting...");
    leaderboard = [];
  }
  console.log(`📌 Current Leaderboard (Before Update):`, JSON.stringify(leaderboard, null, 2));

  const now = Date.now();
  const DUPLICATE_LAP_INTERVAL = 5000;

  let entry = leaderboard.find(lap => lap.driver === driver && lap.car === car);

  if (entry) {   
    console.log(`🔄 Updating existing entry for ${driver} in ${car}`);   
    if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { // check if this lap is a duplicate
      console.warn(`Duplicate lap detected within 5 seconds. Ignoring.`);
        return;
    }
      
      entry.lastLapTimestamp = now;
      entry.lapTimes.push(lapTime);
      entry.fastestLap = Math.min(entry.fastestLap, lapTime);
      entry.currentLap += 1;
  } else {
    console.log(`➕ Adding NEW driver ${driver} with ${car} to the leaderboard.`);
        
    entry = {
        driver,
        car,
        lapTimes: [lapTime],
        fastestLap: lapTime,
        currentLap: 1,
        lastLapTimestamp: now,
      };
    leaderboard.push(entry);
  }

  console.log(`✅ Leaderboard (After Update):`, JSON.stringify(leaderboard, null, 2));
  saveLeaderboard();
  emitEvent('leaderboardUpdated', getLeaderboard());
}
  
function getLeaderboard() {
  console.log(`📢 Fetching Leaderboard...`);
  console.log(`📌 Raw Leaderboard:`, JSON.stringify(leaderboard, null, 2));
  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array! Resetting...");
    leaderboard = [];
  }

  const filtered = leaderboard
        .filter(entry => entry.fastestLap !== undefined) // Avoid undefined values
        .sort((a, b) => Number(a.fastestLap) - Number(b.fastestLap)); // Sort by fastest lap time

    console.log(`🎯 Filtered Leaderboard:`, JSON.stringify(filtered, null, 2));
    return filtered;
}
  
export {
    saveLeaderboard,
    loadLeaderboard,
    leaderboard,
    updateLeaderboard,  
    resetLeaderboard,
    getLeaderboard,
    emitEvent,
    attachSocketIO,
};  
