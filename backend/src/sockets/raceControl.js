//backend/src/sockets/raceControl.js
import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { updateLeaderboard, getLeaderboard } from '../models/leaderboard.js';
import { raceSessions, getCurrentRace } from '../models/raceSessions.js';

function lapCompleted(ioInstance, raceId, car, driver, lapTime) { // handle a completed lap
  console.log("Processing lapCompleted:", { raceId, car, driver, lapTime });
    
    const currentRace = getCurrentRace();
     //const race = raceSessions.find((r) => r.id === Number(raceId));
     /*if (!raceId || !car || !driver || !lapTime) { // check for missing fields
        console.error("Missing required lap details!");
        return;
        }  
    */  if (!currentRace || currentRace.id !== Number(raceId) || currentRace.status !== "active") {
        console.error(`Race ${raceId} is not started yet. Ignoring lap.`);
        ioInstance.emit("errorMsg", { message: `Race ${raceId} has not started yet.` });
        return;
    }   
    const now = Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000; //

    const lastLap = laps
        .filter((lap) => lap.raceId === raceId && lap.car === car && lap.driver === driver)
        .sort((a, b) => b.timestamp - a.timestamp)[0];

    if (lastLap && now - lastLap.timestamp < DUPLICATE_LAP_INTERVAL) {
        console.warn(`Duplicate lap detected. Ignoring lap for ${car} and ${driver}.`);
        return;
    }
   
    /*const lapEntry = { raceId, car, driver, lapTime, timestamp: now };
    laps.push(lapEntry);
    saveLaps(); 

      if (!race || race.status !== "active" ) {
        console.error(`Race ${raceId} is not started yet. Ignoring lap.`);
        ioInstance.emit("errorMsg", { message: `Race ${raceId} has not started yet.` });
        return;
    }*/ 
    const raceLaps = getLapsForRace(raceId); // get laps for race
    console.log(`Checking for existing laps... Total laps stored: ${raceLaps.length}`);   
    

    const lapEntry = addLap(raceId, car, driver, lapTime); 
        if (lapEntry.error) {
        console.warn(`${lapEntry.error}`);
        return;
    }
    console.log("Updated laps:", raceLaps);
    updateLeaderboard (car, driver,lapTime);

    console.log("Race is started, recording lap...");
    ioInstance.emit('leaderboardUpdated', { lapEntry});
}

export {
    lapCompleted,
};
