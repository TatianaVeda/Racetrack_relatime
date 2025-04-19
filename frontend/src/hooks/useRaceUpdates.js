import { useState, useEffect } from 'react';
import { getSocket, connectAsPublic } from '../config/socket';

// Custom hook for getting race updates in real-time
export const useRaceUpdates = (socket = null) => {
  const [raceStatus, setRaceStatus] = useState({
    inProgress: false,
    mode: 'Safe',
    remainingTime: 0
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let socketInstance;
    
    try {
      // Try to get existing socket or create a new one
      if (socket) {
        socketInstance = socket;
      } else {
        try {
          socketInstance = getSocket();
        } catch (err) {
          // If no socket exists, create a new one
          socketInstance = connectAsPublic('guest');
        }
      }
      
      // Handle initial data
      socketInstance.on('init', (data) => {
        console.log('useRaceUpdates received init data:', data);
        if (data.raceStatus) {
          console.log('Setting race status from init:', data.raceStatus);
          setRaceStatus(data.raceStatus);
        } else {
          console.warn('No race status in init data');
        }
        setLoading(false);
      });
      
      // Handle race started updates
      socketInstance.on('race:started', (data) => {
        console.log('useRaceUpdates received race:started:', data);
        if (data.raceStatus) {
          console.log('Setting race status from race:started:', data.raceStatus);
          setRaceStatus(data.raceStatus);
        } else {
          console.warn('No race status in race:started event');
        }
      });
      
      // Handle race mode changes
      socketInstance.on('race:mode-change', (status) => {
        console.log('useRaceUpdates received race:mode-change:', status);
        setRaceStatus(status);
      });
      
      // Handle race session ended
      socketInstance.on('race:session-ended', (data) => {
        console.log('useRaceUpdates received race:session-ended:', data);
        if (data.raceStatus) {
          console.log('Setting race status from race:session-ended:', data.raceStatus);
          setRaceStatus(data.raceStatus);
        } else {
          console.warn('No race status in race:session-ended event');
        }
      });
      
      // Handle timer updates
      socketInstance.on('timer:update', (data) => {
        if (data.remaining) {
          setRaceStatus(prev => ({
            ...prev,
            remainingTime: data.remaining
          }));
        }
      });
      
      // Handle errors
      socketInstance.on('error', (data) => {
        setError(data.message);
      });

      // Add this one line to request initial state
      if (socketInstance.connected) {
        socketInstance.emit('request:init');
      }

    } catch (err) {
      console.error('Error initializing socket in useRaceUpdates:', err);
      setError('Failed to connect to server');
      setLoading(false);
    }
    
    return () => {
      if (socketInstance) {
        socketInstance.off('init');
        socketInstance.off('race:started');
        socketInstance.off('race:mode-change');
        socketInstance.off('race:session-ended');
        socketInstance.off('timer:update');
        socketInstance.off('error');
      }
    };
  }, [socket]);

  return { raceStatus, setRaceStatus, error, loading };
};

// Functions to control race from components
export const startRace = () => {
  try {
    const socket = getSocket();
    socket.emit('race:start');
  } catch (err) {
    console.error('Error starting race:', err);
  }
};

export const changeRaceMode = (mode) => {
  try {
    const socket = getSocket();
    socket.emit('race:mode-change', { mode });
  } catch (err) {
    console.error('Error changing race mode:', err);
  }
};

export const endRaceSession = () => {
  try {
    const socket = getSocket();
    socket.emit('race:end-session');
  } catch (err) {
    console.error('Error ending race session:', err);
  }
}; 