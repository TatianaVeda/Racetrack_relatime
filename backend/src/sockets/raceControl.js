//backend/src/sockets/raceControl.js
import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { updateLeaderboard, getLeaderboard } from '../models/leaderboard.js';
import { getRaceById } from '../models/raceSessions.js';
import { raceSessions } from '../models/raceSessions.js';

function lapCompleted(ioInstance, raceId, car, driver, lapTime) {
    console.log("Processing lapCompleted:", { raceId, driver, car, lapTime });

    let race = getRaceById(raceId);
    if (!race) {
        console.error("Race not found:", raceId);
        return;
    }

    console.log("Current race status:", race.status);  // Debug log

    if (!race || race.status !== "started") {
        console.error(`Race ${raceId} is not started yet. Ignoring lap.`);
        ioInstance.emit("errorMsg", { message: `Race ${raceId} has not started yet.` });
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
