import React, { useState, useEffect, useRef } from 'react';
import { connectAsPublic, getSocket } from '../config/socket';
import { useRaceUpdates } from '../hooks/useRaceUpdates';
import { useTimer } from '../hooks/useTimer';

const LeaderBoard = () => {
  const { raceStatus, setRaceStatus } = useRaceUpdates();
  const { formattedTime } = useTimer();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSession, setCurrentSession] = useState(null);
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const previousLeaderboard = useRef([]);

  useEffect(() => {
    // Connect as a public role (no auth needed)
    const socket = connectAsPublic('guest');
    
    // Handle initial data
    socket.on('init', (data) => {
      setLeaderboard(data.leaderboard || []);
      setCurrentSession(data.currentSession);
      setLoading(false);
    });
    
    // Listening for leaderboard updates
    socket.on('leaderboard:update', (data) => {
      console.log('[Leaderboard] Received update:', JSON.stringify(data).substring(0, 200) + '...');
      
      // Process the leaderboard data
      let processedLeaderboard;
      
      // Check if data is already an array (new format) or needs to be extracted (old format)
      if (Array.isArray(data)) {
        processedLeaderboard = data;
      } else if (data && data.leaderboard && Array.isArray(data.leaderboard)) {
        processedLeaderboard = data.leaderboard;
      } else {
        console.error('[Leaderboard] Invalid leaderboard data:', data);
        return; // Exit if data is invalid
      }
      
      // Process each driver to ensure all times are formatted correctly
      processedLeaderboard = processedLeaderboard.map(driver => {
        const updatedDriver = { ...driver };
        
        // Log the raw driver data for debugging
        console.log(`[Leaderboard] Processing driver ${driver.carNumber}:`, 
                    `lastLapTime=${driver.lastLapTime}`, 
                    `lastLapTimeFormatted=${driver.lastLapTimeFormatted}`,
                    `fastestLap=${driver.fastestLap}`,
                    `fastestLapFormatted=${driver.fastestLapFormatted}`);
        
        // Ensure last lap time is formatted
        if (driver.lastLapTime !== null && driver.lastLapTime !== undefined) {
          if (!driver.lastLapTimeFormatted) {
            updatedDriver.lastLapTimeFormatted = `${Number(driver.lastLapTime).toFixed(3)}s`;
            console.log(`[Leaderboard] Formatted lastLapTime for driver #${driver.carNumber}: ${updatedDriver.lastLapTimeFormatted}`);
          }
        }
        
        // Ensure fastest lap is formatted
        if (driver.fastestLap !== null && driver.fastestLap !== undefined) {
          if (!driver.fastestLapFormatted) {
            updatedDriver.fastestLapFormatted = `${Number(driver.fastestLap).toFixed(3)}s`;
            console.log(`[Leaderboard] Formatted fastestLap for driver #${driver.carNumber}: ${updatedDriver.fastestLapFormatted}`);
          }
        }
        
        return updatedDriver;
      });
      
      console.log('[Leaderboard] Processed leaderboard:', processedLeaderboard);
      
      // Force a deep copy to ensure React sees the change
      setLeaderboard([...processedLeaderboard]);
    });
    
    // Handle race started
    socket.on('race:started', (data) => {
      console.log('Leaderboard received race started event:', data);
      
      // Set the current session
      setCurrentSession(data.currentSession);
      
      // Use the leaderboard from the server if provided
      if (data.leaderboard && Array.isArray(data.leaderboard)) {
        console.log('Using leaderboard from server:', data.leaderboard);
        setLeaderboard(data.leaderboard);
        previousLeaderboard.current = data.leaderboard;
      }
      // Otherwise initialize leaderboard with current session drivers if available
      else if (data.currentSession && data.currentSession.drivers && Array.isArray(data.currentSession.drivers)) {
        const initialLeaderboard = data.currentSession.drivers.map(driver => ({
          carNumber: driver.carNumber || null,
          driverName: driver.name,
          id: driver.id,
          currentLap: 0,
          fastestLap: null,
          lastLapTime: null,
          positionChanged: false
        }));
        
        console.log('Initializing leaderboard with drivers:', initialLeaderboard);
        setLeaderboard(initialLeaderboard);
        previousLeaderboard.current = initialLeaderboard;
      } else {
        console.warn('No drivers found in currentSession or leaderboard, keeping existing leaderboard');
      }
      
      // Update race status
      if (data.raceStatus) {
        setRaceStatus(data.raceStatus);
      }
    });
    
    // Handle race session ended
    socket.on('race:session-ended', () => {
      // Keep the last leaderboard showing after race ends
    });
    
    // Clean up listeners on unmount
    return () => {
      socket.off('init');
      socket.off('leaderboard:update');
      socket.off('race:started');
      socket.off('race:session-ended');
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => {
        console.error(`Error attempting to enable full-screen mode: ${e.message}`);
      });
      setFullscreenMode(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setFullscreenMode(false);
      }
    }
  };

  // Get the proper flag color based on the race mode
  const getFlagColor = () => {
    switch (raceStatus.mode) {
      case 'Safe': return 'green';
      case 'Hazard': return 'yellow';
      case 'Danger': return 'red';
      case 'Finish': return 'checkered';
      default: return 'red';
    }
  };

  if (loading) {
    return <div>Loading leaderboard...</div>;
  }

  return (
    <div className={`leaderboard ${fullscreenMode ? 'fullscreen' : ''}`}>
      <div className="leaderboard-header">
        <h1>Race Leaderboard</h1>
        <button className="fullscreen-btn" onClick={toggleFullscreen}>
          {fullscreenMode ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>
      </div>
      
      <div className="race-info">
        {currentSession && (
          <h2 className="race-name">{currentSession.name}</h2>
        )}
        <div className="timer-flag-container">
          <div className="race-timer">
            <span className="timer-label">Time Remaining:</span>
            <span className="timer-value">{formattedTime}</span>
          </div>
          <div className={`race-flag ${getFlagColor()}`}>
            <span className="flag-label">Current Flag:</span>
            <span className="flag-value">{raceStatus.mode}</span>
            {raceStatus.mode === 'Finish' && (
              <span className="flag-finish-message" style={{ 
                marginLeft: '10px',
                fontWeight: 'bold',
                color: raceStatus.mode === 'Finish' ? '#e65100' : 'inherit'
              }}>
                Race is now complete
              </span>
            )}
          </div>
        </div>
      </div>
      
      {leaderboard.length === 0 ? (
        <div className="no-results">
          <p>No lap times recorded yet.</p>
        </div>
      ) : (
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>Position</th>
              <th>Car</th>
              <th>Driver</th>
              <th>Current Lap</th>
              <th>Fastest Lap</th>
              <th>Last Lap</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((driver, index) => (
              <tr 
                key={driver.carNumber} 
                className={`${index === 0 ? 'leader' : ''} ${driver.positionChanged ? 'position-change' : ''}`}
              >
                <td>{index + 1}</td>
                <td>{driver.carNumber}</td>
                <td>{driver.driverName}</td>
                <td>{driver.currentLap}</td>
                <td>{driver.fastestLapFormatted || (driver.fastestLap ? `${driver.fastestLap.toFixed(3)}s` : '-')}</td>
                <td>{driver.lastLapTimeFormatted || (driver.lastLapTime ? `${driver.lastLapTime.toFixed(3)}s` : '-')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default LeaderBoard; 