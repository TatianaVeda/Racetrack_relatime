import React, { useState, useEffect } from 'react';
import { getSocket, connectAsPublic } from '../config/socket';

const LapLineTracker = ({ socket }) => {
  const [currentRace, setCurrentRace] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [raceInProgress, setRaceInProgress] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [pressedButtons, setPressedButtons] = useState(new Set());
  const [recentLapMessage, setRecentLapMessage] = useState(null);
  const [raceMode, setRaceMode] = useState('Safe');

  useEffect(() => {
    if (socket) {
      console.log('LapLineTracker: Socket received, requesting initial state');
      socket.emit('request:init');
    }
  }, [socket]);

  useEffect(() => {
    // Use the socket passed as prop if available, otherwise try to get it from the socket module
    const socketToUse = socket || (() => {
      try {
        return getSocket();
      } catch (err) {
        console.error('Error getting socket:', err);
        setSocketError('Socket connection error. Please refresh the page.');
        return null;
      }
    })();
    
    if (!socketToUse) return;
    
    console.log('Setting up socket listeners in LapLineTracker');
    
    // Handle initial data
    socketToUse.on('init', (data) => {
      console.log('Received init data:', data);
      setRaceInProgress(data.raceStatus?.inProgress || false);
      setRaceMode(data.raceStatus?.mode || 'Safe');
      if (data.currentSession) {
        setCurrentRace({
          name: data.currentSession.name,
          drivers: data.currentSession.drivers
        });
      }
      setLoading(false);
    });
    
    // Handle race started
    socketToUse.on('race:started', (data) => {
      console.log('Received race started:', data);
      setRaceInProgress(true);
      setRaceMode(data.raceStatus?.mode || 'Safe');
      setRecentLapMessage(null); // Clear any previous race messages
      if (data.currentSession) {
        setCurrentRace({
          name: data.currentSession.name,
          drivers: data.currentSession.drivers
        });
      }
    });
    
    // Handle race mode change
    socketToUse.on('race:mode-change', (status) => {
      console.log('Received race mode change:', status);
      setRaceMode(status.mode);
      if (status.mode === 'Finish') {
        setRecentLapMessage('Race is now in FINISH mode. No more laps can be recorded.');
      }
    });
    
    // Handle race session ended
    socketToUse.on('race:session-ended', () => {
      console.log('Received race ended');
      setRaceInProgress(false);
      setCurrentRace(null);
      setRaceMode('Safe');
      setRecentLapMessage(null); // Clear any finish mode or lap messages
      setPressedButtons(new Set()); // Reset pressed buttons state
    });
    
    // Handle notification
    socketToUse.on('notification', (data) => {
      console.log('Received notification:', data);
      if (data.type === 'error') {
        setError(data.message);
        setTimeout(() => setError(null), 5000);
      } else if (data.type === 'info') {
        setRecentLapMessage(data.message);
      }
    });
    
    // Handle errors
    socketToUse.on('error', (data) => {
      console.error('Socket error:', data);
      setError(data.message);
      setTimeout(() => setError(null), 3000); // Clear error after 3 seconds
    });
    
    // Clean up listeners on unmount
    return () => {
      socketToUse.off('init');
      socketToUse.off('race:started');
      socketToUse.off('race:mode-change');
      socketToUse.off('race:session-ended');
      socketToUse.off('notification');
      socketToUse.off('error');
    };
  }, [socket]);

  const handleLapRecorded = (carNumber) => {
    if (carNumber === null || carNumber === undefined) {
      console.error('[LapLineTracker] Cannot record lap - car number is null or undefined');
      return;
    }

    // Check if race is in Finish mode
    if (raceMode === 'Finish') {
      setError('Race is in Finish mode. No more laps can be recorded.');
      return;
    }

    // Check if socket is connected
    if (!socket.connected) {
      console.error('[LapLineTracker] Socket disconnected, attempting to reconnect...');
      socket.connect();
      setError('Connection lost. Trying to reconnect...');
      return;
    }

    // Provide visual feedback
    const button = document.querySelector(`[data-car-number="${carNumber}"]`);
    if (button) {
      button.classList.add('btn-flash');
      setTimeout(() => button.classList.remove('btn-flash'), 300);
    }

    console.log(`[LapLineTracker] Recording lap for car #${carNumber}`);
    
    // Setup confirmation handler with timeout
    const confirmationHandler = (lapDetails) => {
      console.log(`[LapLineTracker] Lap recorded confirmation for car #${carNumber}:`, lapDetails);
      
      // Show confirmation message if first lap
      if (lapDetails && lapDetails.isFirstLap) {
        if (lapDetails.formattedLapTime) {
          setRecentLapMessage(`Car #${carNumber} first lap: ${lapDetails.formattedLapTime}`);
        } else {
          setRecentLapMessage(`Car #${carNumber} started race`);
        }
      } else if (lapDetails && lapDetails.lastLapTimeFormatted) {
        setRecentLapMessage(`Car #${carNumber} - Lap ${lapDetails.currentLap}: ${lapDetails.lastLapTimeFormatted}`);
      } else {
        setRecentLapMessage(`Car #${carNumber} - Lap recorded`);
      }
      
      // Clean up listener
      socket.off('lap:recorded', confirmationHandler);
    };
    
    // Setup timeout to remove listener if no response
    const timeoutId = setTimeout(() => {
      console.warn(`[LapLineTracker] No confirmation received for car #${carNumber} within 5 seconds`);
      socket.off('lap:recorded', confirmationHandler);
    }, 5000);
    
    // Add listener for confirmation
    socket.on('lap:recorded', confirmationHandler);
    
    // Send the lap:record event
    const carNumberToSend = parseInt(carNumber, 10) || carNumber;
    socket.emit('lap:record', { carNumber: carNumberToSend }, (response) => {
      if (response && !response.success) {
        console.error(`[LapLineTracker] Error recording lap for car #${carNumber}:`, response);
        setError(`Failed to record lap: ${response.message || 'Unknown error'}`);
        clearTimeout(timeoutId);
        socket.off('lap:recorded', confirmationHandler);
      }
    });
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="lap-line-tracker">
      <h1>Lap-Line Tracker</h1>
      
      {(error || socketError) && (
        <div className="error-message" style={{ 
          padding: '10px', 
          margin: '10px 0', 
          backgroundColor: '#ffebee', 
          color: '#c62828', 
          border: '1px solid #ef9a9a', 
          borderRadius: '4px' 
        }}>
          {error || socketError}
        </div>
      )}
      
      {recentLapMessage && (
        <div className="recent-lap-message" style={{ 
          padding: '10px', 
          margin: '10px 0', 
          backgroundColor: '#e8f5e9', 
          color: '#2e7d32', 
          border: '1px solid #a5d6a7', 
          borderRadius: '4px',
          fontWeight: 'bold' 
        }}>
          {recentLapMessage}
        </div>
      )}
      
      {!raceInProgress ? (
        <div className="no-race">
          <h2>No Race In Progress</h2>
          <p>Waiting for race to start...</p>
        </div>
      ) : !currentRace ? (
        <div className="loading-race">
          <h2>Loading Race Data...</h2>
        </div>
      ) : (
        <div className="race-in-progress">
          <h2>Current Race: {currentRace.name}</h2>
          {raceMode === 'Finish' && (
            <div className="race-finish-message" style={{ 
              padding: '10px', 
              margin: '10px 0', 
              backgroundColor: '#fff3e0', 
              color: '#e65100', 
              border: '1px solid #ffb74d', 
              borderRadius: '4px',
              fontWeight: 'bold' 
            }}>
              Race is in FINISH mode. No more laps can be recorded.
            </div>
          )}
          
          <div className="lap-buttons">
            {currentRace.drivers.map((driver) => (
              <button
                key={driver.id}
                className={`lap-button ${pressedButtons.has(driver.carNumber) ? 'pressed' : ''}`}
                onClick={() => handleLapRecorded(driver.carNumber)}
                data-car-number={driver.carNumber}
                disabled={raceMode === 'Finish'}
              >
                <div className="car-number">{driver.carNumber}</div>
                <div className="driver-name">{driver.name}</div>
              </button>
            ))}
          </div>
          
          <div className="instructions">
            <h3>Instructions</h3>
            <p>Press the button for each car as it crosses the lap line.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LapLineTracker; 