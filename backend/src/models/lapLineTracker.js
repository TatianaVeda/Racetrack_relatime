import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '../../data');
const leaderboardPath = path.join(dataDir, 'leaderboard.json');
const lapLineStatePath = path.join(dataDir, 'lapLineState.json');

// Lap Line Tracker Model
export class LapLineTracker {
  constructor() {
    this.leaderboard = [];
    this.raceInProgress = false;
    this.startTime = null;
  }

  // Initialize the tracker
  async init() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      // Try to load saved state
      const loaded = await this.loadState();
      
      if (!loaded) {
        console.log('No saved lap tracker state found, loading from leaderboard file');
        await this.loadLeaderboard();
      }
    } catch (error) {
      console.error('Error initializing lap line tracker:', error);
      // Start with empty leaderboard if file doesn't exist or has errors
      this.leaderboard = [];
    }
  }

  // Load leaderboard data from file
  async loadLeaderboard() {
    try {
      // Try to load from lap line state file first
      const lapLineExists = await fs.access(lapLineStatePath).then(() => true).catch(() => false);
      if (lapLineExists) {
        console.log(`Loading lap tracker data from ${lapLineStatePath}`);
        const data = await fs.readFile(lapLineStatePath, 'utf8');
        const state = JSON.parse(data);
        this.leaderboard = state.leaderboard || [];
      } else {
        // Fall back to leaderboard file for backward compatibility
        console.log(`Lap line state file not found, trying leaderboard file ${leaderboardPath}`);
        const data = await fs.readFile(leaderboardPath, 'utf8');
        this.leaderboard = JSON.parse(data);
      }
      
      // Ensure leaderboard is an array
      if (!Array.isArray(this.leaderboard)) {
        console.warn('LapLineTracker: Leaderboard data is not an array, initializing empty array');
        this.leaderboard = [];
      }
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      this.leaderboard = [];
    }
  }

  // Save leaderboard data to file
  async saveLeaderboard() {
    try {
      // Save to lap line state file instead of leaderboard file to avoid conflicts
      await this.saveState();
      return true;
    } catch (error) {
      console.error('Error saving leaderboard:', error);
      return false;
    }
  }

  // Start a new race with the given drivers
  startRace(drivers) {
    this.raceInProgress = true;
    this.startTime = Date.now();
    
    // Initialize the leaderboard with the race drivers
    this.leaderboard = drivers.map(driver => ({
      carNumber: driver.carNumber,
      driverName: driver.name,
      currentLap: 0,
      fastestLap: null,
      lastLapTime: null,
      lapTimes: []
    }));
    
    return this.leaderboard;
  }

  // Record a lap for a car
  recordLap(carNumber) {
    // Convert carNumber to number if it's a string
    carNumber = parseInt(carNumber, 10);
    
    if (!this.raceInProgress) {
      return { success: false, message: 'No race in progress' };
    }

    const driverIndex = this.leaderboard.findIndex(d => d.carNumber === carNumber);
    if (driverIndex === -1) {
      return { success: false, message: 'Car not found in race' };
    }

    const driver = this.leaderboard[driverIndex];
    const currentTime = Date.now();
    
    // For the first lap, calculate time since race start
    if (driver.currentLap === 0) {
      const lapTimeMs = currentTime - this.startTime;
      const lapTime = parseFloat((lapTimeMs / 1000).toFixed(3));
      
      driver.currentLap = 1;
      driver.lastLapTimeRaw = lapTime;
      driver.lastLapTime = lapTime;
      driver.lastLapTimeFormatted = `${lapTime.toFixed(3)}s`;
      driver.lastLapStart = currentTime;
      driver.lapTimes = [lapTime];
      driver.fastestLap = lapTime;
      driver.fastestLapFormatted = `${lapTime.toFixed(3)}s`;
      
      // Save the updated leaderboard
      this.saveLeaderboard();
      
      return { success: true, message: 'First lap recorded', leaderboard: this.leaderboard };
    }
    
    // Calculate lap time in seconds
    const lapTimeMs = currentTime - driver.lastLapStart;
    const lapTime = parseFloat((lapTimeMs / 1000).toFixed(3));
    
    // Update driver data
    driver.currentLap += 1;
    driver.lastLapTimeRaw = lapTime; // Store raw value for calculations
    driver.lastLapTime = lapTime; // Keep for backward compatibility
    driver.lastLapTimeFormatted = `${lapTime.toFixed(3)}s`; // Always set formatted value
    driver.lapTimes.push(lapTime);
    
    // Update fastest lap if this is the fastest or first lap
    if (driver.fastestLap === null || lapTime < driver.fastestLap) {
      driver.fastestLap = lapTime;
      driver.fastestLapFormatted = `${lapTime.toFixed(3)}s`;
    }
    
    // Update last lap start time
    driver.lastLapStart = currentTime;
    
    // Log the updated driver state
    console.log(`Updated driver ${driver.carNumber} data:`, {
      lap: driver.currentLap,
      lastLapTime: driver.lastLapTime,
      lastLapTimeRaw: driver.lastLapTimeRaw,
      lastLapTimeFormatted: driver.lastLapTimeFormatted,
      fastestLap: driver.fastestLap,
      fastestLapFormatted: driver.fastestLapFormatted
    });
    
    // Sort the leaderboard by fastest lap (null values at the end)
    this.leaderboard.sort((a, b) => {
      if (a.fastestLap === null) return 1;
      if (b.fastestLap === null) return -1;
      return a.fastestLap - b.fastestLap;
    });
    
    // Save the updated leaderboard
    this.saveLeaderboard();
    
    return { 
      success: true, 
      message: 'Lap recorded', 
      leaderboard: this.leaderboard 
    };
  }

  // End the current race
  endRace() {
    this.raceInProgress = false;
    return this.leaderboard;
  }

  // Get the current leaderboard
  getLeaderboard() {
    // Always ensure we return an array
    return Array.isArray(this.leaderboard) ? this.leaderboard : [];
  }

  // Reset the leaderboard
  reset() {
    this.leaderboard = [];
    this.raceInProgress = false;
    this.startTime = null;
    return this.leaderboard;
  }
  
  // Save LapLineTracker model state
  async saveState() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      const state = {
        leaderboard: this.leaderboard,
        raceInProgress: this.raceInProgress,
        startTime: this.startTime,
        timestamp: Date.now()
      };
      
      await fs.writeFile(lapLineStatePath, JSON.stringify(state, null, 2));
      console.log(`Lap tracker state saved to ${lapLineStatePath}`);
      return true;
    } catch (error) {
      console.error('Error saving lap tracker state:', error);
      return false;
    }
  }
  
  // Load LapLineTracker model state
  async loadState() {
    try {
      const exists = await fs.access(lapLineStatePath).then(() => true).catch(() => false);
      if (exists) {
        const data = await fs.readFile(lapLineStatePath, 'utf8');
        const state = JSON.parse(data);
        
        this.leaderboard = state.leaderboard || [];
        this.raceInProgress = state.raceInProgress || false;
        this.startTime = state.startTime;
        
        console.log(`Lap tracker state loaded from ${lapLineStatePath}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error loading lap tracker state:', error);
      return false;
    }
  }
} 