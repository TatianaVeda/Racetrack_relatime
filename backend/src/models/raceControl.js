// Race control model for managing race modes and status
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class RaceControl {
  constructor(raceDuration) {
    this.raceDuration = raceDuration; // Race duration in seconds
    this.raceStatus = {
      inProgress: false,
      mode: 'Danger', // 'Safe', 'Hazard', 'Danger', 'Finish'
      startTime: null,
      endTime: null,
      remainingTime: 0,
      interval: null
    };
    
    // Define the path to the state file
    this.stateFile = path.join(__dirname, '../../data/raceControl.json');
  }

  // Start the race
  startRace() {
    if (this.raceStatus.inProgress) {
      return { success: false, message: 'Race already in progress' };
    }

    this.raceStatus.inProgress = true;
    this.raceStatus.mode = 'Safe';
    this.raceStatus.startTime = Date.now();
    this.raceStatus.endTime = Date.now() + (this.raceDuration * 1000);
    this.raceStatus.remainingTime = this.raceDuration;

    return { success: true, status: this.getRaceStatus() };
  }

  // Change the race mode
  setRaceMode(mode) {
    if (!this.raceStatus.inProgress && mode !== 'Danger') {
      return { success: false, message: 'No race in progress' };
    }

    // Valid modes
    const validModes = ['Safe', 'Hazard', 'Danger', 'Finish'];
    if (!validModes.includes(mode)) {
      return { success: false, message: 'Invalid race mode' };
    }

    // If race is in 'Finish' mode, it cannot be changed to any other mode
    if (this.raceStatus.mode === 'Finish' && mode !== 'Finish') {
      return { success: false, message: 'Race is already in Finish mode and cannot be changed' };
    }

    this.raceStatus.mode = mode;
    return { success: true, status: this.getRaceStatus() };
  }

  // End the race session
  endRaceSession() {
    if (!this.raceStatus.inProgress) {
      return { success: false, message: 'No race in progress' };
    }

    // Race must be in 'Finish' mode to end the session
    if (this.raceStatus.mode !== 'Finish') {
      return { success: false, message: 'Race must be in Finish mode to end the session' };
    }

    this.raceStatus.inProgress = false;
    this.raceStatus.mode = 'Danger';
    this.raceStatus.endTime = Date.now();
    this.raceStatus.remainingTime = 0;

    return { success: true, status: this.getRaceStatus() };
  }

  // Update remaining time
  updateRemainingTime() {
    if (!this.raceStatus.inProgress) {
      return this.raceStatus.remainingTime;
    }

    const now = Date.now();
    const elapsedTime = Math.floor((now - this.raceStatus.startTime) / 1000);
    this.raceStatus.remainingTime = Math.max(0, this.raceDuration - elapsedTime);

    // If time is up and race is not in 'Finish' mode, automatically set to 'Finish'
    if (this.raceStatus.remainingTime === 0 && this.raceStatus.mode !== 'Finish') {
      this.raceStatus.mode = 'Finish';
    }

    return this.raceStatus.remainingTime;
  }

  // Get current race status
  getRaceStatus() {
    // Update the remaining time first
    this.updateRemainingTime();
    
    return {
      inProgress: this.raceStatus.inProgress,
      mode: this.raceStatus.mode,
      remainingTime: this.raceStatus.remainingTime,
      startTime: this.raceStatus.startTime,
      endTime: this.raceStatus.endTime
    };
  }

  // Reset race status (for when server restarts)
  reset() {
    this.raceStatus = {
      inProgress: false,
      mode: 'Danger',
      startTime: null,
      endTime: null,
      remainingTime: 0,
      interval: null
    };
    return this.getRaceStatus();
  }

  // Initialize the model when starting the server
  async init() {
    try {
      // Try to load the saved state
      const loaded = await this.loadState();
      
      if (!loaded) {
        console.log('No saved race control state found, using default state');
      } else {
        console.log('Race control state restored:', this.raceStatus);
        
        // If the race was in progress, check if there is time left
        if (this.raceStatus.inProgress) {
          // Check how much time has passed since the last save
          const currentTime = Date.now();
          const elapsedTime = this.raceStatus.startTime ? 
            Math.floor((currentTime - this.raceStatus.startTime) / 1000) : 0;
          
          // If there is time left, update the remaining time
          if (elapsedTime < this.raceDuration) {
            this.raceStatus.remainingTime = this.raceDuration - elapsedTime;
          } else {
            // If time has run out, automatically set mode to "Finish"
            this.raceStatus.mode = 'Finish';
            this.raceStatus.remainingTime = 0;
          }
        }
      }
      
      // Update the remaining time based on the current time
      this.updateRemainingTime();
      
      return true;
    } catch (error) {
      console.error('Error initializing race control:', error);
      return false;
    }
  }

  // Methods for saving and loading state
  async saveState() {
    try {
      const state = {
        raceStatus: this.raceStatus,
        timestamp: Date.now()
      };
      
      await fs.mkdir(path.dirname(this.stateFile), { recursive: true });
      await fs.writeFile(this.stateFile, JSON.stringify(state, null, 2));
      console.log(`Race control state saved to ${this.stateFile}`);
      return true;
    } catch (error) {
      console.error('Error saving race control state:', error);
      return false;
    }
  }

  async loadState() {
    try {
      const exists = await fs.access(this.stateFile).then(() => true).catch(() => false);
      if (exists) {
        const data = await fs.readFile(this.stateFile, 'utf8');
        const state = JSON.parse(data);
        this.raceStatus = state.raceStatus;
        console.log(`Race control state loaded from ${this.stateFile}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error loading race control state:', error);
      return false;
    }
  }
} 