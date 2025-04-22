// Timer utility for race countdown

export class Timer {
  constructor(duration, onTick, onComplete) {
    this.duration = duration; // Duration in seconds
    this.onTick = onTick;
    this.onComplete = onComplete;
    this.endTime = null;
    this.interval = null;
    this.remaining = 0;
    this.isRunning = false;
  }

  // Start the timer
  start() {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.endTime = Date.now() + (this.duration * 1000);
    this.remaining = this.duration;

    // Call onTick immediately to initialize UI
    if (this.onTick) {
      this.onTick(this.remaining);
    }

    // Set up interval to update every second
    this.interval = setInterval(() => {
      this.tick();
    }, 1000);

    return this.remaining;
  }

  // Pause the timer
  pause() {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    clearInterval(this.interval);
    this.interval = null;

    return this.remaining;
  }

  // Resume the timer
  resume() {
    if (this.isRunning || this.remaining <= 0) {
      return;
    }

    this.isRunning = true;
    this.endTime = Date.now() + (this.remaining * 1000);

    // Call onTick immediately to update UI
    if (this.onTick) {
      this.onTick(this.remaining);
    }

    this.interval = setInterval(() => {
      this.tick();
    }, 1000);

    return this.remaining;
  }

  // Reset the timer
  reset() {
    this.pause();
    this.remaining = this.duration;
    
    if (this.onTick) {
      this.onTick(this.remaining);
    }

    return this.remaining;
  }

  // Update the timer
  tick() {
    if (!this.isRunning) {
      return;
    }

    const now = Date.now();
    this.remaining = Math.max(0, Math.ceil((this.endTime - now) / 1000));

    if (this.onTick) {
      this.onTick(this.remaining);
    }

    if (this.remaining <= 0) {
      this.pause();
      
      if (this.onComplete) {
        this.onComplete();
      }
    }

    return this.remaining;
  }

  // Add method to Timer class
  setRemaining(seconds) {
    this.remaining = seconds;
    this.endTime = Date.now() + (seconds * 1000);
    
    if (this.onTick) {
      this.onTick(this.remaining);
    }
    return this.remaining;
  }

  // Get remaining time
  getRemaining() {
    if (this.isRunning) {
      const now = Date.now();
      this.remaining = Math.max(0, Math.ceil((this.endTime - now) / 1000));
    }
    return this.remaining;
  }

  // Check if timer is running
  isActive() {
    return this.isRunning;
  }
} 