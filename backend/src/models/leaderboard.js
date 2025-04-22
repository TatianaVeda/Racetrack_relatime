import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '../../data');
const leaderboardPath = path.join(dataDir, 'leaderboard.json');

// Leaderboard Model for handling race results
export class Leaderboard {
  constructor() {
    this.leaderboard = [];
  }

  // Initialize the leaderboard
  async init() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      // Try to load saved state
      const loaded = await this.loadState();
      
      if (!loaded) {
        console.log('No saved leaderboard state found, loading from leaderboard file');
        await this.loadLeaderboard();
      }
    } catch (error) {
      console.error('Error initializing leaderboard:', error);
      this.leaderboard = [];
    }
  }

  // Load leaderboard data from file
  async loadLeaderboard() {
    try {
      const data = await fs.readFile(leaderboardPath, 'utf8');
      this.leaderboard = JSON.parse(data);
      
      // Ensure leaderboard is an array
      if (!Array.isArray(this.leaderboard)) {
        console.warn('Leaderboard data is not an array, initializing empty array');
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
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      // Make sure we're saving a valid leaderboard array
      const dataToSave = JSON.stringify(this.leaderboard || [], null, 2);
      await fs.writeFile(leaderboardPath, dataToSave, 'utf8');
    } catch (error) {
      console.error('Error saving leaderboard:', error);
    }
  }

  // Get current leaderboard
  getLeaderboard() {
    // Always ensure we return an array
    return Array.isArray(this.leaderboard) ? this.leaderboard : [];
  }

  // Update the leaderboard with data from the lap line tracker
  updateLeaderboard(data) {
    // Ensure data is valid before updating
    if (data) {
      if (Array.isArray(data)) {
        this.leaderboard = data;
        this.saveLeaderboard();
      } else {
        console.error('Attempted to update leaderboard with non-array data:', data);
      }
    } else {
      console.error('Attempted to update leaderboard with invalid data:', data);
    }
    return this.getLeaderboard();
  }

  // Clear the leaderboard
  clearLeaderboard() {
    this.leaderboard = [];
    this.saveLeaderboard();
    return this.leaderboard;
  }

  // Save Leaderboard model state
  async saveState() {
    try {
      // Ensure data directory exists
      await fs.mkdir(dataDir, { recursive: true });
      
      const state = {
        leaderboard: this.leaderboard,
        timestamp: Date.now()
      };
      
      await fs.writeFile(leaderboardPath, JSON.stringify(state, null, 2));
      console.log(`Leaderboard state saved to ${leaderboardPath}`);
      return true;
    } catch (error) {
      console.error('Error saving leaderboard state:', error);
      return false;
    }
  }
  
  // Load Leaderboard model state
  async loadState() {
    try {
      const exists = await fs.access(leaderboardPath).then(() => true).catch(() => false);
      if (exists) {
        const data = await fs.readFile(leaderboardPath, 'utf8');
        const state = JSON.parse(data);
        
        this.leaderboard = state.leaderboard || [];
        
        console.log(`Leaderboard state loaded from ${leaderboardPath}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error loading leaderboard state:', error);
      return false;
    }
  }
} 