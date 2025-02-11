// src/models/lapLineTracker.js

const fs = require('fs');
const path = require('path');
const { loadRaceSessions, raceSessions } = require('./raceSessions');
const { emitEvent, getLeaderboard, updateLeaderboard } = require("./leaderboard"); 
const lapsFilePath = path.resolve(__dirname, '../../data/laps.json');
const laps = []; // store lap times

function attachSocketIO(io) {
    ioInstance = io;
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
    console.log("Found race:", race);
    console.log('Validating driver and car:', { driver, car });
    console.log('Race drivers:', race.drivers);

    const driverInRace = race.drivers.find((d) => d.name === driver && d.car === car);
    if (!driverInRace) {
        return { error: `Driver ${driver} with car ${car} is not part of race ${raceId}.` };
    }

    const now = Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000;
    const lastLap = laps  // find last recorded lap for this driver and car
        .filter(lap => lap.raceId === raceId && lap.driver === driver && lap.car === car)
        .sort((a, b) => b.timestamp - a.timestamp)[0];   
    if (lastLap && (now - lastLap.timestamp) < DUPLICATE_LAP_INTERVAL) { // check if the last lap was too recent
        console.warn(`Duplicate lap detected. Ignoring lap for ${driver} in ${car}.`);
        return { error: `Duplicate lap detected for race ${raceId}, driver ${driver}, car ${car}.` };
    }
    const lapEntry = { raceId, driver, car, lapTime, timestamp: now };
    laps.push(lapEntry);
    saveLaps();
    console.log("Saved lap data:", laps);

    updateLeaderboard(driver, car, lapTime); 
    emitEvent("leaderboardUpdated", getLeaderboard());
    console.log("Leaderboard after update:", getLeaderboard());
    const ONE_HOUR = 60 * 60 * 1000; //clean up old laps older than 1 hour
    const cutoffTime = Date.now() - ONE_HOUR;
    laps.splice(0, laps.length, ...laps.filter(lap => lap.timestamp > cutoffTime));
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
    laps.splice(0, laps.length, ...laps.filter((lap) => lap.raceId !== raceId));
    return { message: `Removed ${initialLength - laps.length} laps for race ID ${raceId}.` };
}

module.exports = {
    addLap,
    getLapsForRace,
    resetLapsForRace,
    attachSocketIO,
    updateLeaderboard,
};
