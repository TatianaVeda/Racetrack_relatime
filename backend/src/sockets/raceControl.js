//backend/src/sockets/raceControl.js

import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
//import { updateLeaderboard, getLeaderboard } from '../models/leaderboard.js';

function lapCompleted(io, raceId, car, driver, lapTime) { // handle a completed lap
    console.log("Processing lapCompleted:", { raceId, driver, car, lapTime });
    if (!raceId || !driver || !car || !lapTime) { // check for missing fields
        console.error("Missing required lap details!");
        return;
    }
    const raceLaps = getLapsForRace(raceId); // get laps for race
    console.log(`Checking for existing laps... Total laps stored: ${raceLaps.length}`);   
    
    const lapEntry = addLap(raceId, car, driver, lapTime); 
    
    if (lapEntry.error) {
        console.warn(`${lapEntry.error}`);
        return;
    }
    console.log("Updated laps:", raceLaps);
    updateLeaderboard(driver, car, lapTime);
    io.emit('leaderboardUpdated', lapEntry);
}

export {
    lapCompleted,
};
