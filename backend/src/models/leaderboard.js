// backend/src/models/leaderboard.js
import { loadRaceSessions } from './raceSessions.js';

let ioInstance = null;

export function attachSocketIO(io) {
  ioInstance = io;
}

export function emitEvent(eventName, data) {
  if (ioInstance) {
    ioInstance.emit(eventName, data);
  }
}

export function loadLeaderboard() {
  try {
    const raceSessionsData = loadRaceSessions();
    const leaderboard = [];
    
    // Process each race session to extract leaderboard data
    if (raceSessionsData.raceSessions && Array.isArray(raceSessionsData.raceSessions)) {
      raceSessionsData.raceSessions.forEach(session => {
        if (session.cars && Array.isArray(session.cars)) {
          session.cars.forEach(car => {
            // Find if this car already exists in the leaderboard
            const existingEntry = leaderboard.find(entry => 
              entry.carNumber === car.number && 
              entry.driverName === car.driver
            );
            
            if (existingEntry) {
              // Update existing entry if this lap is faster
              if (car.lapTime && (!existingEntry.fastestLap || car.lapTime < existingEntry.fastestLap)) {
                existingEntry.fastestLap = car.lapTime;
              }
              if (car.currentLap > existingEntry.currentLap) {
                existingEntry.currentLap = car.currentLap;
              }
              if (car.lastLapTimestamp) {
                existingEntry.lastLapTimestamp = car.lastLapTimestamp;
              }
            } else {
              // Add new entry
              leaderboard.push({
                carNumber: car.number,
                driverName: car.driver,
                fastestLap: car.lapTime || null,
                currentLap: car.currentLap || 0,
                lastLapTimestamp: car.lastLapTimestamp || null
              });
            }
          });
        }
      });
    }
    
    // Sort by fastest lap time (null values at the end)
    return leaderboard.sort((a, b) => {
      if (!a.fastestLap) return 1;
      if (!b.fastestLap) return -1;
      return a.fastestLap - b.fastestLap;
    });
  } catch (error) {
    console.error("Error loading leaderboard:", error);
    return [];
  }
}

export function getLeaderboard() {
  return loadLeaderboard();
}  
