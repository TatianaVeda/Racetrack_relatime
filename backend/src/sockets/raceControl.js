//backend/src/sockets/raceControl.js

import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { getLeaderboard, updateLeaderboard } from '../models/leaderboard.js';

function lapCompleted(io, raceId, car, driver, lapTime = null) { // handle a completed lap
    console.log("Processing lapCompleted:", { raceId, driver, car, lapTime });
    if (!raceId || !driver || !car) { // check for required fields
        console.error("Missing required lap details!");
        return;
    }
    const raceLaps = getLapsForRace(raceId); // get laps for race
    console.log(`Checking for existing laps... Total laps stored: ${raceLaps.length}`);   
    
    // We now pass null for lapTime to let the system calculate it based on timestamps
    const lapEntry = addLap(raceId, car, driver, lapTime); 
    
    if (lapEntry.error) {
        console.warn(`${lapEntry.error}`);
        return;
    }
    console.log("Updated laps:", raceLaps);
    updateLeaderboard(car, driver, lapTime, raceId);
    io.emit('leaderboardUpdated', getLeaderboard(raceId));
}

export {
    lapCompleted,
};
