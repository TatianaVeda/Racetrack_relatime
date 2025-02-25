// src/models/lapLineTracker.js

import fs from 'fs';
import path from 'path';
import { loadRaceSessions, raceSessions,  attachSocketIO  } from './raceSessions.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lapsFilePath = path.resolve(__dirname, '../../data/laps.json');
const laps = []; // store lap times

//let ioInstance = null;
/* 
function attachSocketIO(io) {
    ioInstance  = io;
} */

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
        fs.writeFileSync(lapsFilePath, JSON.stringify(laps, null, 2));
    } catch (err) {
        console.error('Error saving laps.json:', err.message);
    }
}

function addLap(raceId, driver, car, lapTime) {
    loadRaceSessions();
    loadLaps();
    console.log('Validating driver and car:', { driver, car });
    console.log('Race drivers:', race.drivers);
    
    if (!raceId || !driver || !car || lapTime == null) {
        return { error: 'All fields (raceId, driver, car, lapTime) are required.' };
    }

    if (typeof lapTime !== 'number' || lapTime <= 0) {
        return { error: 'Lap time must be a positive number.' };
    }

    const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
    if (!race) {
        console.error(`No race found with ID: ${raceId}`);
        return { error: `Invalid race ID: ${raceId}` };
    }

    const driverInRace = race.drivers.find((d) => d.name === driver && d.car === car);
    if (!driverInRace) {
        return { error: `Driver ${driver} with car ${car} is not part of race ${raceId}.` };
    }

    if (laps.some((lap) => lap.raceId === raceId && lap.driver === driver && lap.car === car && lap.lapTime === lapTime)) {
        return { error: `Duplicate lap detected for race ${raceId}, driver ${driver}, car ${car}.` };
    }

    const lapEntry = { raceId, driver, car, lapTime };
    laps.push(lapEntry);
    saveLaps();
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
    return { message: `Removed ${initialLength - laps.length} laps for race ID ${raceId}.` };
}

export {
    addLap,
    getLapsForRace,
    resetLapsForRace,
    attachSocketIO
};
