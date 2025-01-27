// backend/src/sockets/raceControl.js

const { addLap } = require('../models/lapLineTracker'); 

function lapCompleted(io, raceId, driver, car, lapTime) { // handle a completed lap
    const lapEntry = addLap(raceId, driver, car, lapTime); 
    io.emit('lapCompleted', lapEntry);
}

module.exports = {
    lapCompleted,
};
