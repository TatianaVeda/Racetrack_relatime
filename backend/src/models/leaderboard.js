// backend/src/models/leaderboard.js
import {
  raceSessions, 
  saveRaceSessions,
  getStoredLeaderboard
} from '../models/raceSessions.js';

import { getSocketInstance } from '../sockets/socketServer.js';

let ioInstance = getSocketInstance();

function emitEvent(eventName, data) {
    if (ioInstance) ioInstance.emit(eventName, data);
    else console.error("ioInstance is null! Event not emitted.");
} 

/**
 * Reset all leaderboard entries for a race
 * @param {number} raceId - ID of the race to reset
 */
function resetLeaderboard(raceId) {
    // Find the race
    const race = raceSessions.find(r => Number(r.id) === Number(raceId));
    if (!race) {
        console.error(`Race with ID ${raceId} not found`);
        return;
    }
    
    // Reset lap data for all cars
    for (const car of race.cars) {
        car.laps = [];
        car.fastestLap = null;
        car.currentLap = 0;
    }
    
    // Save changes
    saveRaceSessions();
    
    // Notify clients
    emitEvent("leaderboardUpdated", getStoredLeaderboard(raceId));
    console.log(`Leaderboard reset for race ID ${raceId}`);
}

/**
 * Update the leaderboard with a new lap time
 * @param {number} car - Car number
 * @param {string} driver - Driver name
 * @param {number} lapTime - Lap time in milliseconds (can be null for warmup lap)
 * @param {number} raceId - ID of the race 
 */
function updateLeaderboard(car, driver, lapTime, raceId) {
    console.log(`Updating Leaderboard:`, { car, driver, lapTime, raceId });
    
    // If no parameters, just refresh the leaderboard from storage
    if (car === null && driver === null && lapTime === null) {
        console.log(`Refreshing leaderboard for race ${raceId}`);
        emitEvent('leaderboardUpdated', getStoredLeaderboard(raceId));
        return;
    }
    
    // If no raceId is provided, try to find the active race
    if (!raceId) {
        const activeRace = raceSessions.find(r => r.status === 'active' || r.status === 'finishing');
        if (activeRace) {
            raceId = activeRace.id;
        } else {
            console.error("No race ID provided and no active race found");
            return;
        }
    }
    
    // Find the race
    const race = raceSessions.find(r => Number(r.id) === Number(raceId));
    if (!race) {
        console.error(`Race with ID ${raceId} not found`);
        return;
    }
    
    // Find the car
    const carObj = race.cars.find(c => Number(c.number) === Number(car) && c.driver === driver);
    if (!carObj) {
        console.error(`Car #${car} with driver "${driver}" not found in race ${raceId}`);
        return;
    }
    
    console.log(`📌 Current Car Data (Before Update):`, JSON.stringify(carObj, null, 2));
    
    const now = Date.now();
    const DUPLICATE_LAP_INTERVAL = 1000; // 1 second to prevent double-clicks
    
    // Check for duplicate laps (within 1 second)
    const lastLap = carObj.laps && carObj.laps.length > 0 
        ? carObj.laps[carObj.laps.length - 1]
        : null;
    
    if (lastLap && (now - lastLap.timestamp) < DUPLICATE_LAP_INTERVAL) {
        console.warn(`Ignoring potential duplicate lap for ${driver} with car #${car} - too soon after previous lap`);
        // Don't update, but also don't treat as an error
        return;
    }
    
    // Initialize laps array if needed
    if (!carObj.laps) {
        carObj.laps = [];
    }
    
    // Determine if this is a warmup lap or a timed lap
    const isWarmupLap = carObj.laps.length === 0;
    
    // Calculate lap time if needed
    let calculatedLapTime = lapTime;
    if (!isWarmupLap && lapTime === null && carObj.laps.length > 0) {
        // Calculate from previous lap timestamp
        const previousLap = carObj.laps[carObj.laps.length - 1];
        calculatedLapTime = now - previousLap.timestamp;
    }
    
    // Add the new lap
    carObj.laps.push({
        timestamp: now,
        lapTime: calculatedLapTime
    });
    
    // Update fastest lap if this isn't a warmup lap and there's a valid lap time
    if (!isWarmupLap && calculatedLapTime !== null) {
        if (carObj.fastestLap === null || carObj.fastestLap === undefined) {
            carObj.fastestLap = calculatedLapTime;
        } else if (calculatedLapTime < carObj.fastestLap) {
            carObj.fastestLap = calculatedLapTime;
        }
    }
    
    console.log(`✅ Car Data (After Update):`, JSON.stringify(carObj, null, 2));
    
    // Save changes
    saveRaceSessions();
    
    // Notify clients
    emitEvent('leaderboardUpdated', getStoredLeaderboard(raceId));
}

/**
 * Get the current leaderboard for a race - Uses getStoredLeaderboard from raceSessions.js
 * @param {number} raceId - ID of the race
 * @returns {Array} Array of leaderboard entries
 */
function getLeaderboard(raceId) {
    console.log(`📢 Fetching Leaderboard for race ${raceId}...`);
    
    // Use the shared implementation from raceSessions.js
    return getStoredLeaderboard(raceId);
}

export {
    resetLeaderboard,
    getLeaderboard,
    updateLeaderboard
};  
