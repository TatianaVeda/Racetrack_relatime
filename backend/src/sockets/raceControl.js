//backend/src/sockets/raceControl.js
import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { updateLeaderboard, getLeaderboard } from '../models/leaderboard.js';
import { raceSessions } from '../models/raceSessions.js';

function lapCompleted(ioInstance, raceId, car, driver, lapTime) { // handle a completed lap
    console.log("Processing lapCompleted:", { raceId, car, driver, lapTime });
    
    const race = raceSessions.find((r) => r.id === Number(raceId));
     if (!raceId || !car || !driver || !lapTime) { // check for missing fields
        console.error("Missing required lap details!");
        return;
    } 
    // if (!race || race.status !== "active" ) {
    //     console.error(`Race ${raceId} is not started yet. Ignoring lap.`);
    //     ioInstance.emit("errorMsg", { message: `Race ${raceId} has not started yet.` });
    //     return;
    // } 
    const raceLaps = getLapsForRace(raceId); // get laps for race
    console.log(`Checking for existing laps... Total laps stored: ${raceLaps.length}`);   
    
    const lapEntry = addLap(raceId, car, driver, lapTime); 
        if (lapEntry.error) {
        console.warn(`${lapEntry.error}`);
        return;
    }
    console.log("Updated laps:", raceLaps);
    updateLeaderboard (car, driver,lapTime);

    console.log(`RaceSessions count: ${raceSessions.length}`);
    raceSessions.forEach((r, i) => {
    console.log(`Race ${i}: ID ${r.id}, status: ${r.status}`);
});

    console.log("Race is started, recording lap...");
    ioInstance.emit('leaderboardUpdated', { lapEntry});
}

export {
    lapCompleted,
};
