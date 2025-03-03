//backend/src/sockets/raceControl.js

//import { addLap } from '../models/lapLineTracker.js'; 

function lapCompleted(io, raceId, driver, car, lapTime) { // handle a completed lap
    const lapEntry = addLap(raceId, driver, car, lapTime); 
    io.emit('lapCompleted', lapEntry);
}

export {
    lapCompleted,
};
