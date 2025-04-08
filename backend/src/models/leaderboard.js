// backend/src/models/leaderboard.js
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { emitter, EVENT_TYPES } from '../utils/eventEmitter.js';

// Initialize the leaderboard as an array of entries
let leaderboard = [];

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const leaderboardFile = path.resolve(__dirname, '../../data/leaderboard.json');

// Instead of direct import, use dependency injection for socket
let socket = null;

// Set the socket instance
export function setSocket(socketInstance) {
  socket = socketInstance;
  console.log("Socket instance set in leaderboard module");
  return socket;
}

// Create a simple cache mechanism to prevent excessive file I/O
let lastLoadTime = 0;
const CACHE_TTL = 2000; // 2 seconds

// Central function to get leaderboard with caching
function getLeaderboardData(forceReload = false) {
    const now = Date.now();
    
    // If cache is valid and no force reload requested, return cached data
    if (!forceReload && now - lastLoadTime < CACHE_TTL && leaderboard.length > 0) {
        return leaderboard;
    }
    
    // Otherwise load from file
    try {
        if (fs.existsSync(leaderboardFile)) {
            const data = fs.readFileSync(leaderboardFile, "utf-8");
            const parsed = JSON.parse(data);
            
            if (Array.isArray(parsed)) {
                leaderboard = parsed;
                console.log("Leaderboard loaded successfully");
            } else {
                console.error("Leaderboard file does not contain an array");
                leaderboard = [];
            }
        } else {
            console.log("No leaderboard file exists, initializing empty leaderboard");
            leaderboard = [];
        }
        
        lastLoadTime = now;
    } catch (err) {
        console.error("Error reading leaderboard file:", err.message);
        leaderboard = [];
    }
    
    return leaderboard;
}

// Load leaderboard from file
function loadLeaderboard() {
    return getLeaderboardData(true); // Force reload
}

// Save leaderboard to file
function saveLeaderboard() {
    try {
        fs.writeFileSync(leaderboardFile, JSON.stringify(leaderboard, null, 2));
        console.log("Leaderboard saved successfully");
    } catch (err) {
        console.error("Error saving leaderboard:", err.message);
    }
}

// Reset the leaderboard
function resetLeaderboard() {
    leaderboard = [];
    saveLeaderboard();
    console.log("Leaderboard reset");
    return leaderboard;
}

// Update the leaderboard with a new lap
function updateLeaderboard(car, driver, timestamp) {
    console.log(`Updating leaderboard for car ${car}, driver ${driver}`);
    
    // Load the latest leaderboard
    getLeaderboardData();
    
    if (!car || !driver) {
        console.error("Missing car or driver information");
        return { error: "Missing car or driver information" };
    }
    
    // Ensure car is a number
    const carNumber = Number(car);
    
    const now = timestamp || Date.now();
    const DUPLICATE_LAP_INTERVAL = 5000; // 5 seconds
    
    // Find the entry for this car/driver
    let entry = leaderboard.find(item => 
        (item.car === carNumber || item.car === car) && item.driver === driver);
    
    // Create a new entry if one doesn't exist
    if (!entry) {
        entry = {
            car: carNumber,
            driver,
            lapTimes: [],
            fastestLap: null,
            currentLap: 0,
            lastLapTimestamp: now
        };
        leaderboard.push(entry);
    }
    
    // Check for duplicate laps (too close together)
    if (entry.lastLapTimestamp && (now - entry.lastLapTimestamp) < DUPLICATE_LAP_INTERVAL) {
        console.warn(`Duplicate lap detected for car ${car}, ignoring`);
        return { error: "Duplicate lap detected" };
    }
    
    // Calculate lap time if this isn't the first lap
    let calculatedLapTime = 0;
    if (entry.currentLap === 0) {
        // First lap, just record start time
        calculatedLapTime = 0;
    } else {
        // Calculate time since last lap
        calculatedLapTime = now - entry.lastLapTimestamp;
    }
    
    // Increment lap counter first
    entry.currentLap += 1;
    
    // Only add lap time if it's not the first lap (we're starting the counter)
    if (entry.currentLap > 1) {
        entry.lapTimes.push(calculatedLapTime);
        
        // Update fastest lap
        if (entry.fastestLap === null || calculatedLapTime < entry.fastestLap) {
            entry.fastestLap = calculatedLapTime;
        }
    }
    
    // Update the timestamp for the next lap calculation
    entry.lastLapTimestamp = now;
    
    // Sort the leaderboard by fastest lap time
    leaderboard.sort((a, b) => {
        // Prioritize cars with valid fastest lap times
        if (a.fastestLap === null && b.fastestLap !== null) return 1;
        if (a.fastestLap !== null && b.fastestLap === null) return -1;
        if (a.fastestLap === null && b.fastestLap === null) {
            // If neither has fastest lap time, sort by current lap count
            return b.currentLap - a.currentLap;
        }
        // Sort by fastest lap time
        return a.fastestLap - b.fastestLap;
    });
    
    // Save and emit the updated leaderboard
    saveLeaderboard();
    console.log('Leaderboard updated');
    
    return entry;
}

// Get the formatted leaderboard for display
function getLeaderboard() {
    // Get the latest leaderboard data
    const currentLeaderboard = getLeaderboardData();
    
    // Format the leaderboard for display
    return currentLeaderboard.map(entry => ({
        car: entry.car,
        driver: entry.driver,
        currentLap: entry.currentLap,
        fastestLap: entry.fastestLap !== null ? 
            (entry.fastestLap / 1000).toFixed(2) : null, // Convert to seconds
        lastLapTime: entry.lapTimes.length > 0 ? 
            (entry.lapTimes[entry.lapTimes.length - 1] / 1000).toFixed(2) : null // Convert to seconds
    }));
}

// Initialize leaderboard on load
loadLeaderboard();

// Update the addLap function to emit events
export function addLap(carNumber, lapTime, position) {
  const cars = getLeaderboardData();
  const carIndex = cars.findIndex(car => car.number === carNumber);
  
  if (carIndex === -1) {
    console.error(`Car #${carNumber} not found in leaderboard`);
    return null;
  }
  
  const car = cars[carIndex];
  const lapNumber = car.laps.length + 1;
  
  // Add the new lap
  car.laps.push({
    lapNumber,
    time: lapTime,
    position: position || lapNumber
  });
  
  // Calculate best lap
  if (!car.bestLap || lapTime < car.bestLap) {
    car.bestLap = lapTime;
  }
  
  // Calculate average lap time
  car.avgLap = car.laps.reduce((sum, lap) => sum + lap.time, 0) / car.laps.length;
  
  // Update lastLapTime
  car.lastLapTime = lapTime;
  
  // Save to file
  saveLeaderboard();
  
  // Emit events for the lap added
  emitter.emit(EVENT_TYPES.LAP_ADDED, { 
    carNumber, 
    lapTime, 
    lapNumber, 
    position 
  });
  
  // Emit through socket if available
  if (socket) {
    socket.emit('lapAdded', { 
      carNumber, 
      lapTime, 
      lapNumber,
      position,
      carData: car
    });
    
    // Also emit full updated leaderboard
    socket.emit('leaderboardUpdated', getLeaderboardData());
  }
  
  return car;
}

// Export for direct access from other modules
export function getLeaderboardModule() {
  // Return the leaderboard module with all its functions
  return {
    getLeaderboardData,
    addLapToLeaderboard,
    clearLeaderboard,
    // Include any other functions that should be accessible
    setSocket
  };
}

export {
    resetLeaderboard,
    getLeaderboard,
    saveLeaderboard,
    updateLeaderboard,
    loadLeaderboard
};  
