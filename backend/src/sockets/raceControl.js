//backend/src/sockets/raceControl.js
import { getLapsForRace, addLap } from '../models/lapLineTracker.js';
import { updateLeaderboard, getLeaderboard } from '../models/leaderboard.js';
import { raceSessions, getCurrentRace, setRaceStatus } from '../models/raceSessions.js';
import { changeFlag } from './raceFlag.js';
import { publish, EVENT_TYPES } from '../utils/eventEmitter.js';

function lapCompleted(ioInstance, raceId, car, driver, lapTime) { 
    console.log("Processing lapCompleted:", { raceId, car, driver, lapTime });
    
    const currentRace = getCurrentRace();
    if (!currentRace || currentRace.status !== "active") {
        console.error(`No active race found. Ignoring lap.`);
        return;
    }
    
    // Use the current race ID instead of the provided one to ensure consistency
    raceId = currentRace.id;
    
    // If driver is empty, try to find from the car number
    if (!driver && car) {
        const carObj = currentRace.cars.find(c => c.number === Number(car) || c.number === car);
        if (carObj && carObj.driver) {
            driver = carObj.driver;
            console.log(`Found driver ${driver} for car ${car}`);
        }
    }
    
    if (!car || !driver) {
        console.error("Missing car or driver information!");
        return;
    }
    
    const now = Date.now();
    const lapEntry = addLap(raceId, car, driver, now); 
    
    if (lapEntry.error) {
        console.warn(`Error processing lap: ${lapEntry.error}`);
        return;
    }
    
    // Update the leaderboard
    updateLeaderboard(car, driver, now);
    
    // Emit leaderboard update to all clients
    const updatedLeaderboard = getLeaderboard();
    ioInstance.emit('leaderboardUpdated', updatedLeaderboard);
    
    console.log("Lap recorded successfully, leaderboard updated");
    
    // Start a new lap timer
    ioInstance.emit('lap-timer-reset');
    
    return lapEntry;
}

export function startRace() {
  try {
    const currentRace = getCurrentRace();
    if (!currentRace) {
      console.error('Cannot start race: No current race selected');
      return false;
    }

    if (currentRace.status === 'active') {
      console.warn('Race is already active');
      return false;
    }

    // Change status to active and store
    setRaceStatus('active');
    
    // Set green flag
    changeFlag('green');
    
    // Publish event that race status changed
    publish(EVENT_TYPES.RACE_STATUS_CHANGED, { 
      ...currentRace, 
      status: 'active' 
    });

    console.log(`Race started: ${currentRace.name}`);
    return true;
  } catch (error) {
    console.error('Error starting race:', error);
    return false;
  }
}

export function endRace() {
  try {
    const currentRace = getCurrentRace();
    if (!currentRace) {
      console.error('Cannot end race: No current race selected');
      return false;
    }

    if (currentRace.status !== 'active') {
      console.warn('Cannot end race: Race is not active');
      return false;
    }

    // Change status to completed and store
    setRaceStatus('completed');
    
    // Set checkered flag
    changeFlag('checkered');
    
    // Publish event that race status changed
    publish(EVENT_TYPES.RACE_STATUS_CHANGED, { 
      ...currentRace, 
      status: 'completed' 
    });

    console.log(`Race completed: ${currentRace.name}`);
    return true;
  } catch (error) {
    console.error('Error ending race:', error);
    return false;
  }
}

export function recordLap(driverId, lapTime) {
  try {
    const currentRace = getCurrentRace();
    if (!currentRace) {
      console.error('Cannot add lap: No current race selected');
      return false;
    }

    if (currentRace.status !== 'active') {
      console.warn('Cannot add lap: Race is not active');
      return false;
    }
    
    // Add the lap and get updated lap data
    const lapData = addLap(driverId, lapTime, currentRace.id);
    
    // Publish event that a lap was added
    publish(EVENT_TYPES.LAP_ADDED, lapData);
    
    console.log(`Lap added for driver ${driverId} with time ${lapTime}`);
    return true;
  } catch (error) {
    console.error('Error adding lap:', error);
    return false;
  }
}

export {
    lapCompleted,
};
