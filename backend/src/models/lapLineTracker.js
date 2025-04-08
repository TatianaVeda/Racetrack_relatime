// src/models/lapLineTracker.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getLeaderboard, updateLeaderboard, resetLeaderboard } from './leaderboard.js'; 
import  { loadRaceSessions, getCurrentRace, raceSessions} from './raceSessions.js';  

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lapsFilePath = path.resolve(__dirname, '../../data/raceSessions.json');
const laps = []; // store lap times

 let ioInstance = null;
 
function attachSocketIO(io) {
    ioInstance  = io;
}
function emitEvent(eventName, data) {
    if (ioInstance) ioInstance.emit(eventName, data);
} 

function loadLaps() {
    if (fs.existsSync(lapsFilePath)) {
        try {
            const data = fs.readFileSync(lapsFilePath, 'utf-8');
            laps.splice(0, laps.length, ...JSON.parse(data));
        } catch (err) {
            console.error('Error reading laps.json:', err.message);
        }
    }
}

function saveLaps() {
    try {
        const existingData = fs.existsSync(lapsFilePath) ? JSON.parse(fs.readFileSync(lapsFilePath, "utf-8")) : [];
        const mergedLaps = [...existingData, ...laps].filter((lap, index, self) =>
            index === self.findIndex((t) => (
                t.raceId === lap.raceId && t.driver === lap.driver && t.car === lap.car && t.timestamp === lap.timestamp
            ))
        );
        fs.writeFileSync(lapsFilePath, JSON.stringify(mergedLaps, null, 2));
    } catch (err) {
        console.error('Error saving laps.json:', err.message);
        }
        /*const existingData = JSON.parse(fs.readFileSync('laps.json', 'utf8')) || [];
        if (!Array.isArray(existingData)) throw new Error("laps.json is not an array");
        existingData.push(newLap);
        fs.writeFileSync('laps.json', JSON.stringify(existingData, null, 2));
      } catch (error) {
        console.error("Error processing laps.json:", error.message); 
      }*/
}

function addLap(raceId, car, driver, lapTime) {
    loadRaceSessions();
    loadLaps();
    console.log('Validating driver and car:', { car, driver  });
    
    
    if (!raceId || !driver || !car || lapTime == null) {
        return { error: 'All fields (raceId, driver, car, lapTime) are required.' };
    }

    if (typeof lapTime !== 'number' || lapTime <= 0) {
        return { error: 'Lap time must be a positive number.' };
    }
    const race =  raceSessions.find((session) => Number(session.id) === Number(raceId)) || getCurrentRace();
    if (!race) {
        console.error(`No race found with ID: ${raceId}`);
        return { error: `Invalid race ID: ${raceId}` };
    }
    /* if (!currentRace || currentRace.id !== Number(raceId)) {
        console.error(`No race found with ID: ${raceId}`);
        return { error: `Invalid race ID: ${raceId}` };
    } */
    console.log("Found race:", race);
    console.log('Validating driver and car:', { car, driver });
    console.log('Race drivers:', race.cars);
    
  /*   const driverInRace = race.drivers.find((d) => d.name === driver && d.car === car);
    if (!driverInRace) {
        return { error: `Driver ${driver} with car ${car} is not part of race ${raceId}.` };
    } */

    const now = Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000;
    const lastLap = laps  // find last recorded lap for this driver and car
        .filter(lap => lap.raceId === raceId && lap.car === car && lap.driver === driver)
        .sort((a, b) => b.timestamp - a.timestamp)[0];   
    if (lastLap && (now - lastLap.timestamp) < DUPLICATE_LAP_INTERVAL) { // check if the last lap was too recent
        console.warn(`Duplicate lap detected. Ignoring lap for ${car} and ${driver}.`);
        return { error: `Duplicate lap detected for race ${raceId}, driver ${driver}, car ${car}.` };
    }
    const lapEntry = { raceId, car, driver, lapTime };
    laps.push(lapEntry);
    saveLaps();
    console.log("Saved lap data:", laps);

    updateLeaderboard( car, driver, lapTime); 
    emitEvent("leaderboardUpdated", getLeaderboard());
    console.log("Leaderboard after update:", getLeaderboard());
    const ONE_HOUR = 60 * 60 * 1000; //clean up old laps older than 1 hour
    const cutoffTime = Date.now() - ONE_HOUR;
    laps.splice(0, laps.length, ...laps.filter(lap => lap.timestamp > cutoffTime));
    saveLaps();

    updateLeaderboard(car, driver, lapTime); 

    emitEvent("leaderboardUpdated", getLeaderboard());
    console.log("Leaderboard after update:", getLeaderboard());

    return lapEntry;
}

function getLapsForRace(raceId) {
    loadLaps();
    return laps.filter((lap) => lap.raceId === raceId);
}

 function resetLapsForRace(raceId) {
    loadLaps();
    const initialLength = laps.length;

    const filteredLaps = laps.filter((lap) => lap.raceId !== raceId);
    laps.splice(0, laps.length, ...filteredLaps);

    saveLaps();
    resetLeaderboard();
    return { message: `Removed ${initialLength - laps.length} laps for race ID ${raceId}.` };
}
export {
    addLap,
    getLapsForRace,
    resetLapsForRace,
    attachSocketIO
  };
