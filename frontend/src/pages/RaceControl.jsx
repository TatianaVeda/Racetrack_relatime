import React, { useState, useEffect } from 'react';
import { getSocket, connectAsPublic } from '../config/socket';
import { useRaceUpdates, startRace, changeRaceMode, endRaceSession } from '../hooks/useRaceUpdates';
import TimerDisplay from '../components/TimerDisplay';

const RaceControl = ({ socket }) => {
  const { raceStatus, error, loading } = useRaceUpdates(socket);
  const [nextSession, setNextSession] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [socketError, setSocketError] = useState(null);

  // Debug function to log state
  const logCurrentState = () => {
    console.log('Current component state:');
    console.log('- raceStatus:', raceStatus);
    console.log('- currentSession:', currentSession);
    console.log('- nextSession:', nextSession);
    console.log('- inProgress:', raceStatus.inProgress);
  };

  useEffect(() => {
    if (socket) {
      console.log('RaceControl: Socket received, requesting initial state');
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
    
    console.log('Setting up socket listeners in RaceControl');
    
    // Handle initial data
    socketToUse.on('init', (data) => {
      console.log('Received init data:', data);
      setNextSession(data.nextSession);
      setCurrentSession(data.currentSession);
      
      // If there's a current session and race is in progress, make sure we display it
      if (data.raceStatus?.inProgress && data.currentSession) {
        console.log('Race already in progress, setting current session');
        setCurrentSession(data.currentSession);
      }
      
      logCurrentState();
    });
    
    // Handle session updates
    socketToUse.on('sessions:update', (data) => {
      console.log('Received sessions update:', data);
      setNextSession(data.nextSession);
      logCurrentState();
    });
    
    // Handle race started
    socketToUse.on('race:started', (data) => {
      console.log('Received race started:', data);
      
      // Always set current session when race starts
      if (data.currentSession) {
        console.log('Setting current session on race start:', data.currentSession);
        setCurrentSession(data.currentSession);
      } else {
        console.warn('No currentSession data in race:started event');
      }
      
      setNextSession(data.nextSession);
      logCurrentState();
    });
    
    // Handle race ended
    socketToUse.on('race:session-ended', (data) => {
      console.log('Received race ended:', data);
      setCurrentSession(null);
      setNextSession(data.nextSession);
      logCurrentState();
    });
    
    // Clean up listeners on unmount
    return () => {
      socketToUse.off('init');
      socketToUse.off('sessions:update');
      socketToUse.off('race:started');
      socketToUse.off('race:session-ended');
    };
  }, [socket]);

  // Make sure we update display when race status changes
  useEffect(() => {
    console.log('Race status changed:', raceStatus);
    logCurrentState();
  }, [raceStatus]);

  if (loading) {
    return <div>Loading...</div>;
  }

  const handleStartRace = () => {
    console.log('Starting race...');
    startRace();
  };

  const handleModeChange = (mode) => {
    console.log(`Changing race mode to ${mode}...`);
    changeRaceMode(mode);
  };

  const handleEndSession = () => {
    console.log('Ending race session...');
    endRaceSession();
  };

  // Force currentSession to be used if race is in progress
  const displaySession = raceStatus.inProgress && currentSession ? currentSession : 
                         raceStatus.inProgress && !currentSession ? nextSession : 
                         nextSession;
  
  const sessionTitle = raceStatus.inProgress ? "Current Session" : "Next Session";
  
  console.log('Render - Display session:', displaySession);
  console.log('Render - Session title:', sessionTitle);

  // Check if all drivers have car numbers assigned
  const driversWithoutCars = displaySession?.drivers?.filter(driver => !driver.carNumber) || [];
  const canStartRace = displaySession?.drivers?.length > 0 && driversWithoutCars.length === 0;
  
  return (
    <div className="race-control">
      <h1>Race Control</h1>
      
      {(error || socketError) && <div className="error-message">{error || socketError}</div>}
      
      <div className="control-panel">
        <div className="race-status">
          <h2>Race Status</h2>
          <p>
            <strong>Status:</strong> {raceStatus.inProgress ? 'In Progress' : 'Not Running'}
          </p>
          <p>
            <strong>Mode:</strong> {raceStatus.mode}
          </p>
          
          <TimerDisplay />
        </div>
        
        <div className="session-display">
          <h2>{sessionTitle}</h2>
          {!displaySession ? (
            <p>No {raceStatus.inProgress ? 'current' : 'upcoming'} race sessions.</p>
          ) : (
            <div>
              <h3>{displaySession.name}</h3>
              <h4>Drivers:</h4>
              {displaySession.drivers.length === 0 ? (
                <p>No drivers assigned yet</p>
              ) : (
                <ul>
                  {displaySession.drivers.map((driver) => (
                    <li key={driver.id}>
                      {driver.carNumber ? (
                        <span className="car-number">Car #{driver.carNumber}</span>
                      ) : (
                        <span className="car-number-missing" style={{ color: 'red' }}>No car assigned</span>
                      )}
                      : {driver.name}
                    </li>
                  ))}
                </ul>
              )}
              
              {!raceStatus.inProgress && nextSession && nextSession.drivers.length > 0 && (
                <div>
                  {driversWithoutCars.length > 0 && (
                    <div className="warning-message" style={{ 
                      color: '#856404', 
                      backgroundColor: '#fff3cd', 
                      padding: '10px', 
                      borderRadius: '4px', 
                      margin: '10px 0',
                      border: '1px solid #ffeeba'
                    }}>
                      <strong>Warning:</strong> {driversWithoutCars.length === 1 ? 'A driver does' : 'Some drivers do'} not have cars assigned. 
                      All drivers must have cars assigned before the race can start.
                    </div>
                  )}
                  <button 
                    className="start-race-btn"
                    onClick={handleStartRace}
                    disabled={!canStartRace}
                    style={{ opacity: canStartRace ? 1 : 0.6 }}
                  >
                    Start Race
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        
        {raceStatus.inProgress && (
          <div className="race-controls">
            <h2>Race Controls</h2>
            
            {raceStatus.mode !== 'Finish' ? (
              <div className="mode-buttons">
                <button 
                  className={`mode-btn safe ${raceStatus.mode === 'Safe' ? 'active' : ''}`}
                  onClick={() => handleModeChange('Safe')}
                >
                  Safe
                </button>
                <button 
                  className={`mode-btn hazard ${raceStatus.mode === 'Hazard' ? 'active' : ''}`}
                  onClick={() => handleModeChange('Hazard')}
                >
                  Hazard
                </button>
                <button 
                  className={`mode-btn danger ${raceStatus.mode === 'Danger' ? 'active' : ''}`}
                  onClick={() => handleModeChange('Danger')}
                >
                  Danger
                </button>
                <button 
                  className="mode-btn finish"
                  onClick={() => handleModeChange('Finish')}
                >
                  Finish
                </button>
              </div>
            ) : (
              <div className="end-session">
                <p>Race is in Finish mode. End the session when all cars have returned to the pit lane.</p>
                <button 
                  className="end-session-btn"
                  onClick={handleEndSession}
                >
                  End Session
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RaceControl; 