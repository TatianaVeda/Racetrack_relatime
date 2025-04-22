// Socket server implementation
import { RaceControl } from '../models/raceControl.js';
import { RaceSessions } from '../models/raceSessions.js';
import { LapLineTracker } from '../models/lapLineTracker.js';
import { Leaderboard } from '../models/leaderboard.js';
import { Timer } from '../utils/timer.js';

// Setup socket server
export const setupSocketServer = async (io, raceDuration) => {
  // Initialize models
  const raceControl = new RaceControl(raceDuration);
  const raceSessions = new RaceSessions();
  const lapLineTracker = new LapLineTracker();
  const leaderboard = new Leaderboard();

  // Initialize data from persistent storage
  await raceControl.init();
  await raceSessions.init();
  await lapLineTracker.init();
  await leaderboard.init();

  // Create a timer for the race
  const timer = new Timer(
    raceDuration,
    (remaining) => {
      // On each tick, broadcast the updated time to all clients
      io.emit('timer:update', { remaining });
    },
    () => {
      // When timer completes, automatically set race to 'Finish' mode
      const result = raceControl.setRaceMode('Finish');
      io.emit('race:mode-change', result.status);
    }
  );

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const { accessKey, role } = socket.handshake.auth;

    // Skip auth for public interfaces
    if (['public', 'guest', 'race-driver'].includes(role)) {
      socket.role = role;
      return next();
    }

    // Check access keys for employee interfaces
    let isAuthorized = false;
    
    if (role === 'receptionist' && accessKey === process.env.RECEPTIONIST_KEY) {
      isAuthorized = true;
    } else if (role === 'observer' && accessKey === process.env.OBSERVER_KEY) {
      isAuthorized = true;
    } else if (role === 'safety' && accessKey === process.env.SAFETY_KEY) {
      isAuthorized = true;
    }

    if (isAuthorized) {
      socket.role = role;
      return next();
    }

    // If we get here, authentication failed
    // Add a 500ms delay before responding with auth failure
    console.log(`Authentication failed for role: ${role}`);
    setTimeout(() => {
      next(new Error('Authentication failed'));
    }, 500);
  });

  // Handle socket connections
  io.on('connection', async (socket) => {
    console.log(`Socket connected: ${socket.id}, Role: ${socket.role}`);

    // Send initial state to the client
    const initialState = {
      raceStatus: raceControl.getRaceStatus(),
      currentSession: raceSessions.getCurrentSession(),
      nextSession: raceSessions.getNextSession(),
      allSessions: raceSessions.getSessions(),
      leaderboard: leaderboard.getLeaderboard()
    };

    // Add these right before socket.emit('init', initialState);
    console.log('Preparing to send initial state to client');
    socket.emit('init', initialState);
    
    // Send timer state to client on connection
    if (timer.isActive()) {
      const remaining = timer.getRemaining();
      console.log(`Sending active timer state to new client: ${remaining}s remaining`);
      socket.emit('timer:update', { 
        remaining: remaining,
        isRunning: true
      });
    } else {
      // Even if timer is not active, send its current state for consistency
      console.log('Sending inactive timer state to new client');
      socket.emit('timer:update', { 
        remaining: timer.getRemaining(),
        isRunning: false
      });
    }

    // Handle request for initial state
    socket.on('request:init', () => {
      console.log('Client requested initial state');
      // Create a fresh state object when requested
      const refreshedState = {
        raceStatus: raceControl.getRaceStatus(),
        currentSession: raceSessions.getCurrentSession(),
        nextSession: raceSessions.getNextSession(),
        allSessions: raceSessions.getSessions(),
        leaderboard: leaderboard.getLeaderboard()
      };
      socket.emit('init', refreshedState);
    });

    // === Race Control Events ===
    
    // Start race
    socket.on('race:start', () => {
      if (socket.role !== 'safety') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      console.log('Race start requested');
      
      // First, clear the leaderboard to avoid stale data
      leaderboard.clearLeaderboard();
      console.log('Leaderboard cleared for new race');

      // Reset the lap tracker
      lapLineTracker.reset();
      console.log('Lap tracker reset for new race');

      // Reset the timer if it's still running from a previous race
      timer.pause();
      timer.reset();
      
      const result = raceControl.startRace();
      if (result.success) {
        console.log('Race control started successfully');
        
        // Start the race session
        const sessionResult = raceSessions.startNextSession();
        
        if (sessionResult.success) {
          console.log('Race session started:', sessionResult.session);
          
          // Start the lap tracker with current session drivers
          const currentSession = sessionResult.session;
          
          // Log the current session being started
          console.log('Starting race with current session:', currentSession);
          
          // Ensure all drivers have required fields and consistent naming
          const driversWithRequiredFields = currentSession.drivers.map(driver => ({
            carNumber: driver.carNumber || null,
            name: driver.name,
            id: driver.id
          }));

          console.log('Starting lap tracker with drivers:', driversWithRequiredFields);
          
          // Set lap tracker race in progress flag and start race
          lapLineTracker.raceInProgress = true; 
          lapLineTracker.startRace(driversWithRequiredFields);
          
          // Log the race status
          console.log('Current race status:', result.status);
          
          // Create a clean initial leaderboard for the UI
          const initialLeaderboard = driversWithRequiredFields.map(driver => ({
            carNumber: driver.carNumber,
            driverName: driver.name,
            id: driver.id,
            currentLap: 0,
            fastestLap: null,
            lastLapTime: null
          }));
          
          // Update the leaderboard model
          leaderboard.updateLeaderboard(initialLeaderboard);
          
          // Start the timer
          timer.start();
          console.log('Race timer started');
          
          // Make sure all state is saved after race start
          Promise.all([
            raceControl.saveState(),
            lapLineTracker.saveState(),
            leaderboard.saveState(),
            raceSessions.saveState()
          ]).then(() => {
            console.log('All race states saved after race start');
          }).catch(error => {
            console.error('Error saving race states:', error);
          });
          
          // Broadcast the race status and session to all clients
          const updateData = {
            raceStatus: result.status,
            currentSession: currentSession,
            nextSession: raceSessions.getNextSession(),
            leaderboard: initialLeaderboard
          };
          
          console.log('Broadcasting race:started with data:', updateData);
          io.emit('race:started', updateData);
        } else {
          console.error('Failed to start race session:', sessionResult.message);
          socket.emit('error', { message: sessionResult.message });
        }
      } else {
        console.error('Failed to start race:', result.message);
        socket.emit('error', { message: result.message });
      }
    });

    // Change race mode
    socket.on('race:mode-change', (data) => {
      if (socket.role !== 'safety') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceControl.setRaceMode(data.mode);
      if (result.success) {
        // If race mode is changed to Finish, pause the timer
        if (data.mode === 'Finish') {
          console.log('Race mode changed to Finish, pausing timer');
          timer.pause();
          
          // Update lap line tracker to mark race as not in progress
          lapLineTracker.raceInProgress = false;
          
          // Save updated state
          Promise.all([
            raceControl.saveState(),
            lapLineTracker.saveState()
          ]).then(() => {
            console.log('Race states saved after changing to Finish mode');
          }).catch(error => {
            console.error('Error saving race states:', error);
          });
        }
        
        io.emit('race:mode-change', result.status);
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // End race session
    socket.on('race:end-session', () => {
      if (socket.role !== 'safety') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceControl.endRaceSession();
      if (result.success) {
        // End the current session
        const sessionResult = raceSessions.endCurrentSession();
        
        // Stop the timer
        timer.pause();
        timer.reset();
        
        // End the race in the lap tracker
        lapLineTracker.endRace();
        
        // Clear the leaderboard state for the front desk view
        leaderboard.clearLeaderboard();
        
        // Broadcast the updated state to all clients
        io.emit('race:session-ended', {
          raceStatus: result.status,
          sessions: sessionResult.sessions,
          nextSession: raceSessions.getNextSession(),
          leaderboard: []
        });
        
        console.log('Race session ended, all race state cleared');
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // === Lap Line Tracker Events ===
    
    // Record a lap
    socket.on('lap:record', async (data, callback) => {
      // Check user role
      if (!['public', 'guest', 'observer', 'race-driver'].includes(socket.role)) {
        socket.emit('notification', { 
          type: 'error', 
          message: 'You do not have permission to record laps' 
        });
        return;
      }

      if (!data.carNumber) {
        socket.emit('notification', { 
          type: 'error', 
          message: 'Car number is required' 
        });
        return;
      }

      // Check if race is in Finish mode
      if (raceControl.getRaceStatus().mode === 'Finish') {
        const message = 'Race is in Finish mode, no more laps can be recorded';
        console.log(`[Socket] ${message}`);
        socket.emit('notification', { 
          type: 'info', 
          message: message
        });
        
        if (typeof callback === 'function') {
          callback({ success: false, message: message });
        }
        return;
      }

      // Log the current leaderboard state
      console.log('[Socket] Recording lap for car:', data.carNumber);
      console.log('[Socket] Current leaderboard:', JSON.stringify(lapLineTracker.getLeaderboard()));

      // Record the lap
      const result = lapLineTracker.recordLap(data.carNumber);
      
      if (result.success) {
        // Ensure all drivers have properly formatted lap times
        const updatedLeaderboard = result.leaderboard.map(driver => {
          // Make a copy to avoid modifying the original
          const driverCopy = { ...driver };
          
          // Ensure fastest lap is formatted
          if (driverCopy.fastestLap !== null && !driverCopy.fastestLapFormatted) {
            driverCopy.fastestLapFormatted = `${driverCopy.fastestLap.toFixed(3)}s`;
          }
          
          // Ensure last lap time is formatted
          if (driverCopy.lastLapTime && !driverCopy.lastLapTimeFormatted) {
            driverCopy.lastLapTimeFormatted = `${driverCopy.lastLapTime.toFixed(3)}s`;
          }
          
          return driverCopy;
        });
        
        // Find the driver that just completed a lap
        const updatedDriver = updatedLeaderboard.find(d => d.carNumber === parseInt(data.carNumber, 10));
        console.log('[Socket] Updated driver data:', updatedDriver);
        
        // Broadcast updated leaderboard to all clients
        io.emit('leaderboard:update', updatedLeaderboard);
        
        // Create lap details object
        const lapDetails = {
          carNumber: parseInt(data.carNumber, 10),
          currentLap: updatedDriver ? updatedDriver.currentLap : 0,
          lastLapTimeFormatted: updatedDriver && updatedDriver.lastLapTimeFormatted ? updatedDriver.lastLapTimeFormatted : null,
          formattedLapTime: updatedDriver && updatedDriver.lastLapTimeFormatted ? updatedDriver.lastLapTimeFormatted : null,
          isFirstLap: result.message === 'First lap recorded'
        };
        
        // Additional details for first lap
        if (result.message === 'First lap recorded') {
          lapDetails.message = 'First lap recorded';
        }
        
        // Emit lap:recorded event to let the client know
        socket.emit('lap:recorded', lapDetails);
        
        // Log the success
        console.log(`[Socket] Lap recorded for car ${data.carNumber}: ${result.message}`);
        console.log('[Socket] Updated leaderboard:', JSON.stringify(updatedLeaderboard));
        
        // If callback exists, call it with the result
        if (typeof callback === 'function') {
          callback({ success: true, message: result.message, lapDetails });
        }
      } else {
        // Notify the client of the error
        socket.emit('notification', { 
          type: 'error', 
          message: result.message 
        });
        
        // If callback exists, call it with the error
        if (typeof callback === 'function') {
          callback({ success: false, message: result.message });
        }
      }
    });

    // === Race Sessions Events ===
    
    // Add a new race session
    socket.on('sessions:add', (data) => {
      if (socket.role !== 'receptionist') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceSessions.addSession(data.name);
      io.emit('sessions:update', {
        sessions: raceSessions.getSessions(),
        nextSession: raceSessions.getNextSession()
      });
    });

    // Remove a race session
    socket.on('sessions:remove', (data) => {
      if (socket.role !== 'receptionist') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceSessions.removeSession(data.sessionId);
      if (result.success) {
        io.emit('sessions:update', {
          sessions: result.sessions,
          nextSession: raceSessions.getNextSession()
        });
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // Add a driver to a session
    socket.on('sessions:add-driver', (data) => {
      if (socket.role !== 'receptionist') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceSessions.addDriver(data.sessionId, data.driverName);
      if (result.success) {
        io.emit('sessions:update', {
          sessions: raceSessions.getSessions(),
          nextSession: raceSessions.getNextSession()
        });
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // Remove a driver from a session
    socket.on('sessions:remove-driver', (data) => {
      if (socket.role !== 'receptionist') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const result = raceSessions.removeDriver(data.sessionId, data.driverId);
      if (result.success) {
        io.emit('sessions:update', {
          sessions: raceSessions.getSessions(),
          nextSession: raceSessions.getNextSession()
        });
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // Edit a driver in a session
    socket.on('sessions:edit-driver', (data) => {
      if (socket.role !== 'receptionist') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const updates = {};
      if (data.driverName) updates.name = data.driverName;
      if (data.carNumber) updates.carNumber = parseInt(data.carNumber, 10);

      const result = raceSessions.editDriver(data.sessionId, data.driverId, updates);
      if (result.success) {
        io.emit('sessions:update', {
          sessions: raceSessions.getSessions(),
          nextSession: raceSessions.getNextSession()
        });
      } else {
        socket.emit('error', { message: result.message });
      }
    });

    // Handle disconnections
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return {
    raceControl,
    raceSessions,
    lapLineTracker,
    leaderboard,
    timer
  };
}; 