//backend/src/sockets/raceControl.js
import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { getLeaderboard } from '../models/leaderboard.js';
import { raceSessions, loadRaceSessions, saveRaceSessions } from '../models/raceSessions.js';

function lapCompleted(ioInstance, raceId, car, driver, lapTime) { // handle a completed lap
    console.log("Processing lapCompleted:", { raceId, car, driver, lapTime });
    
    const race = raceSessions.find((r) => r.id === Number(raceId));
     if (!raceId || !car || !driver || !lapTime) { // check for missing fields
        console.error("Missing required lap details!");
        return;
    }
    if (!race || race.status !== "active" ) {
        console.error(`raceControl 1 Race ${raceId} is not started yet. Ignoring lap.`);
        ioInstance.emit("errorMsg", { message: `raceControl  Race ${raceId} has not started yet.` });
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
    
    // Update the car's lap time in the race session
    if (race && race.cars) {
        const carEntry = race.cars.find(c => c.number === car && c.driver === driver);
        if (carEntry) {
            // Update the car's lap time if it's faster than the current one
            if (!carEntry.lapTime || lapTime < carEntry.lapTime) {
                carEntry.lapTime = lapTime;
            }
            // Increment the current lap counter
            carEntry.currentLap = (carEntry.currentLap || 0) + 1;
            // Update the last lap timestamp
            carEntry.lastLapTimestamp = Date.now();
            
            // Save the updated race sessions
            saveRaceSessions();
        }
    }
    
    console.log("Race is started, recording lap...");
    // Emit the full leaderboard data
    ioInstance.emit('leaderboardUpdated', getLeaderboard());
}

export {
    lapCompleted,
};
