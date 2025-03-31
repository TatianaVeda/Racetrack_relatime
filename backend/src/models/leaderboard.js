// backend/src/models/leaderboard.js

import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { getSocketInstance } from '../sockets/socketServer.js';

const __filename = fileURLToPath(import.meta.url); 
const __dirname = path.dirname(__filename);
const leaderboardFile = path.resolve(__dirname, '../../data/leaderboard.json'); // Changed to leaderboard.json

// State variables
let leaderboard = [];
const DUPLICATE_LAP_INTERVAL = 5000; // 5 seconds

// Load leaderboard data initially
loadLeaderboard();

// Function to emit events to socket clients
function emitEvent(eventName, data) {
  const ioInstance = getSocketInstance();
  if (ioInstance) {
    ioInstance.emit(eventName, data);
    console.log(`WebSocket Event Emitted: ${eventName}`);
  } else {
    console.warn("Socket instance is not available for event:", eventName);
  }
}

// Load leaderboard data from disk
export function loadLeaderboard() {
  try {
    if (fs.existsSync(leaderboardFile)) {
      const data = fs.readFileSync(leaderboardFile, "utf-8");
      leaderboard = JSON.parse(data);
      console.log("Leaderboard loaded from file:", leaderboard.length, "entries");
      
      // Ensure leaderboard is always an array
      if (!Array.isArray(leaderboard)) {
        console.warn("Leaderboard data is not an array, resetting...");
        leaderboard = [];
      }
    } else {
      console.log("No leaderboard file found, creating new leaderboard.");
      leaderboard = [];
      saveLeaderboard();
    }
  } catch (err) {
    console.error("Error reading leaderboard file:", err.message);
    leaderboard = [];
  }
  
  return leaderboard;
}

// Save leaderboard data to disk
export function saveLeaderboard() {
  try {
    fs.writeFileSync(leaderboardFile, JSON.stringify(leaderboard, null, 2));
    console.log("Leaderboard saved successfully");
  } catch (err) {
    console.error("Error saving leaderboard:", err.message);
  }
}

// Reset the leaderboard
export function resetLeaderboard() {
  leaderboard = [];
  saveLeaderboard();
  emitEvent("leaderboardUpdated", []);
  console.log("Leaderboard reset");
  return [];
}

// Add a new lap
export function addLap(driver, car, lapTime) {
  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array. Resetting...");
    leaderboard = [];
  }
  
  const entry = leaderboard.find(lap => lap.car === car && lap.driver === driver);
  const now = Date.now();
  
  if (entry) {
    // Check for duplicate laps
    if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { 
      console.warn(`Duplicate lap detected within 5 seconds. Ignoring.`);
      return entry;
    }
    
    entry.lapTimes.push(lapTime);
    entry.fastestLap = Math.min(entry.fastestLap, lapTime);
    entry.currentLap += 1;
    entry.lastLapTimestamp = now;
  } else {
    leaderboard.push({
      car,
      driver,
      lapTimes: [lapTime],
      fastestLap: lapTime,
      currentLap: 1,
      lastLapTimestamp: now
    });
  }
  
  saveLeaderboard();
  emitEvent('leaderboardUpdated', getLeaderboard());
  
  return entry || leaderboard[leaderboard.length - 1];
}

// Update the leaderboard with a new lap
export function updateLeaderboard(car, driver, lapTime) {
  console.log(`Updating Leaderboard:`, { car, driver, lapTime });

  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array. Resetting...");
    leaderboard = [];
  }

  const now = Date.now();
  
  let entry = leaderboard.find(lap => lap.car === car && lap.driver === driver);

  if (!entry) {  
    console.log(`Adding NEW driver ${driver} with ${car} to the leaderboard.`);
    entry = {
      car,
      driver,
      lapTimes: [],
      fastestLap: lapTime,
      currentLap: 1,
      lastLapTimestamp: now,
    };
    leaderboard.push(entry);
  } else {
    // Check for duplicate laps
    if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) { 
      console.warn(`Duplicate lap detected within 5 seconds. Ignoring.`);
      return;
    }

    entry.lapTimes.push(lapTime);
    entry.fastestLap = Math.min(entry.fastestLap, lapTime);
    entry.currentLap += 1;
    entry.lastLapTimestamp = now;
  }

  saveLeaderboard();
  emitEvent('leaderboardUpdated', getLeaderboard());
  return entry;
}

// Get the current leaderboard
export function getLeaderboard() {
  if (!Array.isArray(leaderboard)) {
    console.error("Leaderboard is not an array! Resetting...");
    leaderboard = [];
  }
  
  // Filter and sort the leaderboard
  return leaderboard
    .filter(entry => entry.fastestLap !== undefined) 
    .sort((a, b) => Number(a.fastestLap) - Number(b.fastestLap));
}