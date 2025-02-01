// backend/src/models/lapLineTracker.js

const fs = require("fs");
const path = require("path");
const { loadRaceSessions, raceSessions } = require("./raceSessions");
const { leaderboard, emitEvent, getLeaderboard, updateLeaderboard } = require("./leaderboard"); 

const lapsFilePath = path.resolve(__dirname, "../../data/laps.json");
const laps = []; // store lap times

let ioInstance = null;

function attachSocketIO(io) {
    ioInstance = io;
}

function loadLaps() {
    if (fs.existsSync(lapsFilePath)) {
        try {
            const data = fs.readFileSync(lapsFilePath, "utf-8"); // read file contents as string 
            laps.splice(0, laps.length, ...JSON.parse(data));
        } catch (err) {
            console.error("Error reading laps.json:", err.message);
        }
    }
}

function saveLaps() {
    try {
        fs.writeFileSync(lapsFilePath, JSON.stringify(laps, null, 2));
    } catch (err) {
        console.error("Error saving laps.json:", err.message);
    }
}

function addLap(raceId, driver, car, lapTime) {
    loadRaceSessions();
    loadLaps();

    if (!raceId || !driver || !car || lapTime == null) { // check for missing fields
        return { error: "All fields (raceId, driver, car, lapTime) are required." };
    }

    if (typeof lapTime !== "number" || lapTime <= 0) { // check for valid lap time
        return { error: "Lap time must be a positive number." };
    }

    const race = raceSessions.find((session) => Number(session.id) === Number(raceId)); // check if race exists
    if (!race) {
        console.error(`No race found with ID: ${raceId}`);
        return { error: `Invalid race ID: ${raceId}` };
    }

    console.log("Found race:", race);

    const driverInRace = race.drivers.find((d) => d.name === driver && d.car === car); // check if driver is in race
    if (!driverInRace) {
        return { error: `Driver ${driver} with car ${car} is not part of race ${raceId}.` };
    }

    const now = Date.now(); // get current timestamp

    if (laps.some(lap => // check for duplicate lap
        lap.raceId === raceId &&
        lap.driver === driver && 
        lap.car === car && 
        lap.lapTime === lapTime
    )) {
        console.warn(`Duplicate lap detected. Ignoring lap for ${driver} in ${car}.`);
        return { error: `Duplicate lap detected for race ${raceId}, driver ${driver}, car ${car}.` };
    }    
    
    const lapEntry = { raceId, driver, car, lapTime, timestamp: now }; // create lap entry
    laps.push(lapEntry); // add lap to laps array
    saveLaps();
    console.log("Saved lap data:", laps);

    updateLeaderboard(driver, car, lapTime); 
    emitEvent("leaderboardUpdated", getLeaderboard());
    console.log("Leaderboard after update:", getLeaderboard());

    return lapEntry;
}

function getLapsForRace(raceId) {
    loadLaps();
    return laps.filter((lap) => lap.raceId === raceId); // filter laps by raceId
}

function resetLapsForRace(raceId) {
    loadLaps();
    const initialLength = laps.length; // store initial length
    const filteredLaps = laps.filter((lap) => lap.raceId !== raceId); // filter out laps for raceId
    laps.splice(0, laps.length, ...filteredLaps);
    saveLaps();
    return { message: `Removed ${initialLength - laps.length} laps for race ID ${raceId}.` };
}

module.exports = {
    addLap,
    getLapsForRace,
    resetLapsForRace,
    attachSocketIO,
    updateLeaderboard, 
};
