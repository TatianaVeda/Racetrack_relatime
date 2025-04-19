// Race control model for managing race modes and status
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
} 