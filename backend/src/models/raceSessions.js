import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '../../data');
const raceSessionsPath = path.join(dataDir, 'raceSessions.json');

// Race Sessions model for managing upcoming races
export class RaceSessions {
  constructor() {
    this.sessions = [];
    this.currentSession = null;
  }

  // Initialize race sessions
  async init() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      // Try to load saved state
      const loaded = await this.loadState();
      
      if (!loaded) {
        console.log('No saved race sessions state found, loading from sessions file');
        await this.loadSessions();
      }
    } catch (error) {
      console.error('Error initializing race sessions:', error);
      this.sessions = [];
    }
  }

  // Load sessions from file
  async loadSessions() {
    try {
      const data = await fs.readFile(raceSessionsPath, 'utf8');
      this.sessions = JSON.parse(data);
    } catch (error) {
      console.error('Error loading race sessions:', error);
      this.sessions = [];
    }
  }

  // Save sessions to file
  async saveSessions() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      // Make sure we're saving valid data
      const dataToSave = JSON.stringify(this.sessions || [], null, 2);
      await fs.writeFile(raceSessionsPath, dataToSave, 'utf8');
    } catch (error) {
      console.error('Error saving race sessions:', error);
    }
  }

  // Get all upcoming sessions
  getSessions() {
    return this.sessions;
  }

  // Get the next race session
  getNextSession() {
    return this.sessions.length > 0 ? this.sessions[0] : null;
  }

  // Add a new race session
  addSession(sessionName) {
    const newSession = {
      id: Date.now().toString(),
      name: sessionName,
      drivers: [],
      status: 'upcoming' // 'upcoming', 'in-progress', 'completed'
    };
    
    this.sessions.push(newSession);
    this.saveSessions();
    
    return newSession;
  }

  // Remove a race session
  removeSession(sessionId) {
    const index = this.sessions.findIndex(session => session.id === sessionId);
    if (index === -1) {
      return { success: false, message: 'Session not found' };
    }
    
    this.sessions.splice(index, 1);
    this.saveSessions();
    
    return { success: true, sessions: this.sessions };
  }

  // Add a driver to a session
  addDriver(sessionId, driverName) {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) {
      return { success: false, message: 'Session not found' };
    }
    
    // Check if driver name already exists in this session
    if (session.drivers.some(d => d.name === driverName)) {
      return { success: false, message: 'Driver name already exists in this session' };
    }
    
    const newDriver = {
      id: Date.now().toString(),
      name: driverName,
      carNumber: null  // Initialize with no car number
    };
    
    session.drivers.push(newDriver);
    this.saveSessions();
    
    return { success: true, session };
  }

  // Remove a driver from a session
  removeDriver(sessionId, driverId) {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) {
      return { success: false, message: 'Session not found' };
    }
    
    const driverIndex = session.drivers.findIndex(d => d.id === driverId);
    if (driverIndex === -1) {
      return { success: false, message: 'Driver not found' };
    }
    
    session.drivers.splice(driverIndex, 1);
    this.saveSessions();
    
    return { success: true, session };
  }

  // Edit a driver in a session
  editDriver(sessionId, driverId, updates) {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) {
      return { success: false, message: 'Session not found' };
    }
    
    const driver = session.drivers.find(d => d.id === driverId);
    if (!driver) {
      return { success: false, message: 'Driver not found' };
    }

    // If updating name, check for duplicates
    if (updates.name) {
      if (session.drivers.some(d => d.name === updates.name && d.id !== driverId)) {
        return { success: false, message: 'Driver name already exists in this session' };
      }
      driver.name = updates.name;
    }

    // If updating car number, check if it's available
    if (updates.carNumber) {
      // Check if car number is in valid range
      if (updates.carNumber < 1 || updates.carNumber > 8) {
        return { success: false, message: 'Car number must be between 1 and 8' };
      }
      
      // Check if car number is already taken by another driver
      if (session.drivers.some(d => d.carNumber === updates.carNumber && d.id !== driverId)) {
        return { success: false, message: 'Car number is already assigned to another driver' };
      }
      
      driver.carNumber = updates.carNumber;
    }
    
    this.saveSessions();
    return { success: true, session };
  }

  // Start the next race session
  startNextSession() {
    if (this.sessions.length === 0) {
      return { success: false, message: 'No upcoming race sessions' };
    }
    
    const nextSession = this.sessions[0];
    
    // Check if all drivers have car numbers assigned
    const driversWithoutCars = nextSession.drivers.filter(driver => !driver.carNumber);
    if (driversWithoutCars.length > 0) {
      const driverNames = driversWithoutCars.map(d => d.name).join(', ');
      return { 
        success: false, 
        message: `Cannot start race: ${driverNames} ${driversWithoutCars.length === 1 ? 'does not have a' : 'do not have'} car assigned.` 
      };
    }
    
    nextSession.status = 'in-progress';
    this.currentSession = nextSession;
    
    // Remove the started session from the sessions list
    this.sessions = this.sessions.slice(1);
    
    this.saveSessions();
    
    return { success: true, session: nextSession };
  }

  // End the current race session
  endCurrentSession() {
    if (!this.currentSession) {
      return { success: false, message: 'No race session in progress' };
    }
    
    // Remove the current session from the list
    this.sessions = this.sessions.filter(s => s.id !== this.currentSession.id);
    this.currentSession = null;
    
    this.saveSessions();
    
    return { success: true, sessions: this.sessions };
  }

  // Get the current race session
  getCurrentSession() {
    return this.currentSession;
  }

  // Clear all sessions
  clearSessions() {
    this.sessions = [];
    this.currentSession = null;
    this.saveSessions();
    return { success: true };
  }

  // Save RaceSessions model state
  async saveState() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      const state = {
        sessions: this.sessions,
        currentSession: this.currentSession,
        timestamp: Date.now()
      };
      
      await fs.writeFile(raceSessionsPath, JSON.stringify(state, null, 2));
      console.log(`Race sessions state saved to ${raceSessionsPath}`);
      return true;
    } catch (error) {
      console.error('Error saving race sessions state:', error);
      return false;
    }
  }
  
  // Load RaceSessions model state
  async loadState() {
    try {
      const exists = await fs.access(raceSessionsPath).then(() => true).catch(() => false);
      if (exists) {
        const data = await fs.readFile(raceSessionsPath, 'utf8');
        const state = JSON.parse(data);
        
        this.sessions = state.sessions || [];
        this.currentSession = state.currentSession;
        
        console.log(`Race sessions state loaded from ${raceSessionsPath}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error loading race sessions state:', error);
      return false;
    }
  }
} 