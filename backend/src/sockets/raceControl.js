//backend/src/sockets/raceControl.js

import { getLapsForRace, addLap } from "../models/lapLineTracker.js";
import _default from "../models/leaderboard.js";
const { updateLeaderboard, getLeaderboard } = _default; 

function lapCompleted(io, raceId, driver, car, lapTime) { // handle a completed lap
    console.log("Processing lapCompleted:", { raceId, driver, car, lapTime });
    if (!raceId || !driver || !car || !lapTime) { // check for missing fields
        console.error("Missing required lap details!");
        return;
    }

    const raceLaps = getLapsForRace(raceId); // get laps for race
    console.log(`Checking for existing laps... Total laps stored: ${raceLaps.length}`);

    const lapEntry = addLap(raceId, driver, car, lapTime); // add lap to laps array
    if (lapEntry.error) {
        console.warn(`${lapEntry.error}`);
        return;
    }

    console.log("Updated laps:", raceLaps);
    updateLeaderboard(driver, car, lapTime);

    io.emit("leaderboardUpdated", getLeaderboard());
}

export default {
    lapCompleted,
};
