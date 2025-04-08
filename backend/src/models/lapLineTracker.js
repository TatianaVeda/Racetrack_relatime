// src/models/lapLineTracker.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getLeaderboard, updateLeaderboard, resetLeaderboard } from './leaderboard.js'; 
import { getCurrentRace, raceSessions, getRaceSessions } from './raceSessions.js';  
import { emitter, EVENT_TYPES, subscribe } from '../utils/eventEmitter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lapsFilePath = path.resolve(__dirname, '../../data/laps.json');
let laps = []; // Changed from const to let to allow reassignment
// store lap times

// Cache for lap data
let lapDataCache = null;

// Replace direct socket references with dependency injection
let socketInstance = null;
 
// Set the socket instance after it's initialized elsewhere
export function setSocketInstance(instance) {
  socketInstance = instance;
  console.log("Socket instance set in lapLineTracker module");
  return socketInstance;
}

function emitEvent(eventName, data) {
    if (socketInstance) {
        socketInstance.emit(eventName, data);
        console.log(`Emitted ${eventName} event`);
    } else {
        console.error("socketInstance is null! Event not emitted.");
    }
} 

// Create a simple cache mechanism to prevent excessive file I/O
let lastLoadTime = 0;
const CACHE_TTL = 2000; // 2 seconds

// Central function to get laps with caching
function getLapsData(forceReload = false) {
    const now = Date.now();
    
    // If we have a cache and it's still valid, return it
    if (!forceReload && lapDataCache && now - lastLoadTime < CACHE_TTL && laps.length > 0) {
        return laps;
    }
    
    // Otherwise load from file
    if (fs.existsSync(lapsFilePath)) {
        try {
            const data = fs.readFileSync(lapsFilePath, 'utf-8');
            const parsedData = JSON.parse(data);
            
            if (Array.isArray(parsedData)) {
                laps.splice(0, laps.length, ...parsedData);
                console.log(`Loaded ${laps.length} laps from file`);
                lapDataCache = [...laps]; // Update the cache
            } else {
                console.error("Laps data is not an array");
                laps.splice(0, laps.length);
                lapDataCache = null;
            }
        } catch (err) {
            console.error('Error reading laps file:', err.message);
            laps.splice(0, laps.length);
            lapDataCache = null;
        }
    } else {
        console.log("No laps file exists yet");
        laps.splice(0, laps.length);
        lapDataCache = null;
    }
    
    lastLoadTime = now;
    return laps;
}

function loadLaps() {
    return getLapsData(true); // Force reload
}

function saveLaps() {
    try {
        fs.writeFileSync(lapsFilePath, JSON.stringify(laps, null, 2));
        console.log(`Saved ${laps.length} laps to file`);
    } catch (err) {
        console.error('Error saving laps file:', err.message);
    }
}

function addLap(raceId, car, driver, timestamp) {
    // Get the latest data
    const currentLaps = getLapsData();
    const currentRace = getCurrentRace();
    
    console.log('Recording lap for:', { raceId, car, driver });
    
    // Validate required fields
    if (!raceId || !car) {
        return { error: 'Race ID and car number are required.' };
    }
    
    // Convert to numbers if they're strings
    const numericRaceId = Number(raceId);
    const numericCar = Number(car);
    
    // Validate the race exists and is active
    if (!currentRace) {
        return { error: `No race found with ID: ${raceId}` };
    }
    
    if (currentRace.status !== 'active') {
        return { error: `Race ${raceId} is not active.` };
    }
    
    // If driver is not provided, find it from the car number
    if (!driver && car) {
        const carObj = currentRace.cars.find(c => c.number === numericCar);
        if (carObj && carObj.driver) {
            driver = carObj.driver;
            console.log(`Found driver ${driver} for car ${car}`);
        } else {
            return { error: `No driver found for car ${car} in race ${raceId}` };
        }
    }
    
    // Check for duplicate lap submissions (within 5 seconds)
    const now = timestamp || Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000; // 5 seconds
    
    const lastLap = currentLaps
        .filter(lap => lap.raceId === numericRaceId && lap.car === numericCar)
        .sort((a, b) => b.timestamp - a.timestamp)[0];
    
    if (lastLap && (now - lastLap.timestamp) < DUPLICATE_LAP_INTERVAL) {
        console.warn(`Duplicate lap detected for car ${car}. Ignoring.`);
        return { error: `Duplicate lap detected for race ${raceId}, car ${car}.` };
    }
    
    // Add the lap entry
    const lapEntry = { 
        raceId: numericRaceId, 
        car: numericCar, 
        driver, 
        timestamp: now 
    };
    
    currentLaps.push(lapEntry);
    saveLaps();
    console.log(`Lap recorded for car ${car} in race ${raceId}`);
    
    // Update the leaderboard
    updateLeaderboard(numericCar, driver, now);
    
    // Clean up old laps (older than 1 hour)
    const ONE_HOUR = 60 * 60 * 1000;
    const cutoffTime = Date.now() - ONE_HOUR;
    const recentLaps = currentLaps.filter(lap => lap.timestamp > cutoffTime);
    laps.splice(0, laps.length, ...recentLaps);
    saveLaps();
    
    return lapEntry;
}

function getLapsForRace(raceId) {
    const currentLaps = getLapsData();
    const numericRaceId = Number(raceId);
    return currentLaps.filter(lap => lap.raceId === numericRaceId);
}

// Add proper reset functionality for lap tracking 
export function resetLapsForRace(raceId) {
  console.log(`Resetting lap tracking for race ${raceId}`);
  
  // Reset laps for this race
  const filteredLaps = laps.filter(lap => lap.raceId !== raceId);
  laps.splice(0, laps.length, ...filteredLaps);
  
  // Also reset any lap cache for this race
  lapDataCache = null;
  
  // Emit lap state reset to clients
  if (socketInstance) {
    socketInstance.emit('lapsReset', { raceId });
  }
  
  // Save the updated state
  saveLaps();
  
  return true;
}

// Initialize by loading laps on startup
loadLaps();

// Add reset function
function resetLapTracking() {
  laps = [];
  lapDataCache = null; // Also reset cache
  socketInstance = null;
}

function setSocket(socketInstance) {
  socketInstance = socketInstance;
}

// Add function to listen for race status changes
function listenForRaceStatusChanges() {
  if (!socketInstance) return;
  
  emitter.on(EVENT_TYPES.RACE_STATUS_CHANGED, (data) => {
    if (data.status === 'completed' || data.status === 'upcoming') {
      resetLapTracking();
    }
  });
}

// Make sure this is called when a race is completed
subscribe(EVENT_TYPES.RACE_STATUS_CHANGED, (data) => {
  if (data.status === 'completed' && data.id) {
    resetLapsForRace(data.id);
  }
});

export {
    addLap,
    getLapsForRace,
    resetLapTracking,
    setSocket,
    listenForRaceStatusChanges,
};
