// src/models/lapLineTracker.js
import path from 'path';
import { fileURLToPath } from 'url';
import { updateLeaderboard } from './leaderboard.js'; 
import { 
  loadRaceSessions,  
  raceSessions, 
  addLap, 
  getLaps, 
  getStoredLeaderboard, 
  resetLapsForRace as resetRaceLaps 
} from './raceSessions.js';  

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let ioInstance = null;
 
function attachSocketIO(io) {
    ioInstance = io;
} 

/**
 * Add a lap record to the database
 * @param {number} raceId - ID of the race
 * @param {number} car - Car number
 * @param {string} driver - Driver name
 * @param {number} lapTime - Lap time in milliseconds
 * @returns {Object} Lap entry object or error
 */
function recordLap(raceId, car, driver, lapTime) {
    console.log('Adding lap:', { raceId, car, driver, lapTime });
    
    if (!raceId || !driver || !car || lapTime == null) {
        return { error: 'All fields (raceId, driver, car, lapTime) are required.' };
    }

    if (typeof lapTime !== 'number' || lapTime <= 0) {
        return { error: 'Lap time must be a positive number.' };
    }

    // Verify race exists
    loadRaceSessions();
    const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
    if (!race) {
        console.error(`No race found with ID: ${raceId}`);
        return { error: `Invalid race ID: ${raceId}` };
    }
    console.log("Found race:", race);
    console.log('Validating driver and car:', { car, driver });
    console.log('Race drivers:', race.cars);
    
    // Add lap to persistent storage
    const lapEntry = addLap(raceId, car, driver, lapTime);
    if (lapEntry.error) {
        console.warn(lapEntry.error);
        return lapEntry;
    }

    // Update UI via leaderboard system - updateLeaderboard already emits the "leaderboardUpdated" event
    updateLeaderboard(car, driver, lapTime, raceId); 
    
    // Display the current leaderboard in the logs but don't emit redundant event
    console.log("Leaderboard after update:", getStoredLeaderboard(raceId));

    return lapEntry;
}

/**
 * Get laps for a specific race
 * @param {number} raceId - ID of the race
 * @returns {Array} Array of lap entries for the race
 */
function getLapsForRace(raceId) {
    return getLaps(raceId);
}

/**
 * Reset laps for a specific race
 * @param {number} raceId - ID of the race
 * @returns {Object} Status message
 */
function resetLapsForRace(raceId) {
    const result = resetRaceLaps(raceId);
    // Reset the leaderboard as well - this function also emits event
    updateLeaderboard(null, null, null, raceId);
    return result;
}

export {
    recordLap as addLap,
    getLapsForRace,
    resetLapsForRace,
    attachSocketIO
};
