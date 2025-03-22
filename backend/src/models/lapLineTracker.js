// src/models/lapLineTracker.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { raceSessions, loadRaceSessions } from './raceSessions.js';
import { getLeaderboard, resetLeaderboard } from './leaderboard.js'; 
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lapsFilePath = path.resolve(__dirname, '../../data/raceSessions.json');
const laps = []; // store lap times

 let ioInstance = null;
 
function attachSocketIO(ioInstance) {
    ioInstance  = ioInstance;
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
        fs.writeFileSync(lapsFilePath, JSON.stringify(laps, null, 2));
    } catch (err) {
        console.error('Error saving laps.json:', err.message);
    }
}

function addLap(raceId, car, driver, lapTime) {
    let raceData = loadRaceSessions(); // Load the latest race data
    const race = raceData.find(r => r.id === raceId);

    if (!race) {
        console.error(`No race found with ID: ${raceId}`);
        return null;
    }

    if (race.status !== "started") {
        console.error(`Race ${raceId} is not started yet. Ignoring lap.`);
        return { error: true, raceId };
    }

    if (!race.laps) {
        race.laps = [];
    }

    const lapEntry = { raceId, car, driver, lapTime };
    race.laps.push(lapEntry);

    // Save the updated race data
    fs.writeFileSync(raceSessionsFile, JSON.stringify(raceData, null, 2));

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
