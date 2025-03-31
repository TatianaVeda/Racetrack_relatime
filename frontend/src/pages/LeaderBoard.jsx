import React, { useEffect, useState } from 'react';
import socket from '../config/socket.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';
import '../index.css';

const Leaderboard = () => {
  const { raceTime, formattedRaceTime } = useTimer();
  const { currentRace, flagMode } = useRaceUpdates();
  const [leaderboard, setLeaderboard] = useState([]);
  const [fullscreen, setFullscreen] = useState(false);
  
  // Derive leaderboard from currentRace whenever it changes
  useEffect(() => {
    console.log('Current race updated:', currentRace);
    
    if (!currentRace || !currentRace.cars || !currentRace.cars.length) {
      setLeaderboard([]);
      return;
    }
    
    // Convert the cars array into our leaderboard format
    const newLeaderboard = currentRace.cars.map(car => ({
      car: car.number,
      driver: car.driver,
      currentLap: car.laps ? car.laps.length - 1 : 0, // First lap is warmup
      fastestLap: car.fastestLap ? car.fastestLap / 1000 : null, // Convert to seconds
      lapTimes: (car.laps || []).map(lap => lap.lapTime / 1000).filter(Boolean)
    })).sort((a, b) => {
      if (!a.fastestLap) return 1;
      if (!b.fastestLap) return -1;
      return a.fastestLap - b.fastestLap;
    });
    
    console.log('Derived leaderboard from currentRace:', newLeaderboard);
    setLeaderboard(newLeaderboard);
  }, [currentRace]); // Update whenever currentRace changes
  
  // Still listen for real-time updates from lapLineTracker
  useEffect(() => {
    const handleLeaderboardUpdate = (data) => {
      console.log('Received leaderboard update:', data);
      
      // If we get a comprehensive leaderboard update, use it directly
      if (data && data.leaderboard && Array.isArray(data.leaderboard)) {
        const formattedLeaderboard = data.leaderboard.map(entry => ({
          ...entry,
          fastestLap: entry.fastestLap / 1000, // Convert to seconds
          lapTimes: (entry.lapTimes || []).map(time => time / 1000)
        }));
        setLeaderboard(formattedLeaderboard);
        return;
      }
      
      // If we get a single car update, merge it into our current state
      if (data && data.car && data.driver) {
        setLeaderboard(prev => {
          const lapTime = data.lapTime ? data.lapTime / 1000 : null;
          const driverIndex = prev.findIndex(entry => 
            entry.car === data.car && entry.driver === data.driver
          );
          
          if (driverIndex >= 0) {
            const updatedBoard = [...prev];
            const driver = updatedBoard[driverIndex];
            
            updatedBoard[driverIndex] = {
              ...driver,
              fastestLap: lapTime && (!driver.fastestLap || lapTime < driver.fastestLap) 
                ? lapTime 
                : driver.fastestLap,
              currentLap: data.lapCount || (driver.currentLap + 1),
              lapTimes: [...(driver.lapTimes || []), lapTime].filter(Boolean)
            };
            
            return updatedBoard.sort((a, b) => {
              if (!a.fastestLap) return 1;
              if (!b.fastestLap) return -1;
              return a.fastestLap - b.fastestLap;
            });
          }
          
          // No need to add new drivers here - they should come from currentRace
          return prev;
        });
      }
    };
    
    // Listen for real-time lap updates
    socket.on('leaderboardUpdate', handleLeaderboardUpdate);
    
    return () => {
      socket.off('leaderboardUpdate', handleLeaderboardUpdate);
    };
  }, []); // This only sets up the listener once

  // Format time function
  const formatTime = (timeInSeconds) => {
    if (!timeInSeconds && timeInSeconds !== 0) return '--:--';
    return `${timeInSeconds.toFixed(3)}s`;
  };
  
  // Render lap count with finished indicator
  const renderLapCount = (entry) => {
    // Ensure lap count is never negative
    const lapCount = Math.max(0, entry.currentLap || 0);
    
    if (lapCount >= 4) {
      return (
        <span style={{ 
          color: 'white', 
          background: 'green', 
          padding: '2px 5px',
          borderRadius: '3px',
          fontSize: '0.9em',
          fontWeight: 'bold'
        }}>
          FINISHED
        </span>
      );
    }
    
    return lapCount;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  const getFlagStyle = (mode) => {
    switch (mode) {
      case 'Safe':
        return { backgroundColor: 'green' };
      case 'Hazard':
        return { backgroundColor: 'yellow' };
      case 'Danger':
        return { backgroundColor: 'red' };
      case 'Finish':
        return { 
          backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', 
          backgroundSize: 'cover',
        };
      default:
        return { backgroundColor: 'red' };
    }
  };

  return (
    <div style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif', 
      maxWidth: '1200px', 
      margin: '0 auto',
      position: 'relative'
    }}>
      <h1 style={{ textAlign: 'center', marginBottom: '20px' }}>Leaderboard</h1>
      {/* Race info section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        {/* Flag indicator */}
        <div style={{ 
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <div style={{ 
            width: '60px', 
            height: '40px',
            ...getFlagStyle(flagMode),
            border: '1px solid black' 
          }}></div>
          <span>Race Mode: <strong>{flagMode || 'Not set'}</strong></span>
        </div>
        {/* Race timer */}
        <div style={{ 
          padding: '10px 20px', 
          backgroundColor: '#f5f5f5', 
          borderRadius: '4px',
          fontWeight: 'bold',
          fontSize: '18px'
        }}>
          {raceTime > 0 ? formattedRaceTime : 'No Active Race'}
        </div>
      </div>
      {/* Current race info */}
      {currentRace ? (
        <div style={{ 
          marginBottom: '20px', 
          padding: '10px', 
          backgroundColor: '#f0f8ff', 
          borderRadius: '4px' 
        }}>
          <h2 style={{ margin: '0 0 10px 0' }}>
            Current Race: {currentRace.sessionName || 'Unnamed Race'}
          </h2>
        </div>
      ) : (
        <div style={{ 
          marginBottom: '20px', 
          padding: '10px', 
          backgroundColor: '#fff0f0', 
          borderRadius: '4px',
          textAlign: 'center'
        }}>
          <h2>No Active Race</h2>
        </div>
      )}
      {/* Debug info - Only visible during development */}
      {process.env.NODE_ENV !== 'production' && (
        <div style={{
          marginBottom: '20px',
          padding: '10px',
          backgroundColor: '#f5f5f5',
          borderRadius: '4px',
          fontSize: '12px'
        }}>
          <strong>Debug - Leaderboard State:</strong>
          <pre>{JSON.stringify(leaderboard, null, 2)}</pre>
        </div>
      )}
      
      {/* Leaderboard table */}
      <table style={{ 
        width: '100%', 
        borderCollapse: 'collapse',
        boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
        borderRadius: '4px',
        overflow: 'hidden'
      }}>
        <thead>
          <tr style={{ 
            backgroundColor: '#333', 
            color: 'white',
            textAlign: 'left'
          }}>
            <th style={{ padding: '15px' }}>Position</th>
            <th style={{ padding: '15px' }}>Car</th>
            <th style={{ padding: '15px' }}>Driver</th>
            <th style={{ padding: '15px' }}>Current Lap</th>
            <th style={{ padding: '15px' }}>Fastest Lap Time</th>
          </tr>
        </thead>
        <tbody>
          {leaderboard && leaderboard.length > 0 ? (
            leaderboard.map((entry, index) => (
              <tr key={`${entry.car}-${entry.driver}`} style={{ 
                backgroundColor: index % 2 === 0 ? '#f9f9f9' : 'white',
                borderBottom: '1px solid #ddd'
              }}>
                <td style={{ padding: '12px 15px' }}>{index + 1}</td>
                <td style={{ padding: '12px 15px' }}>{entry.car}</td>
                <td style={{ padding: '12px 15px' }}>{entry.driver}</td>
                <td style={{ padding: '12px 15px' }}>
                  {renderLapCount(entry)}
                </td>
                <td style={{ padding: '12px 15px' }}>
                  {formatTime(entry.fastestLap)}
                </td>
              </tr>
            ))
          ) : (
            currentRace && currentRace.cars ? (
              currentRace.cars.map((car, index) => (
                <tr key={`${car.number}-${car.driver}`} style={{ 
                  backgroundColor: index % 2 === 0 ? '#f9f9f9' : 'white',
                  borderBottom: '1px solid #ddd'
                }}>
                  <td style={{ padding: '12px 15px' }}>{index + 1}</td>
                  <td style={{ padding: '12px 15px' }}>{car.number}</td>
                  <td style={{ padding: '12px 15px' }}>{car.driver}</td>
                  <td style={{ padding: '12px 15px' }}>
                    {car.laps && car.laps.length > 0 ? Math.max(0, car.laps.length - 1) : 0}
                  </td>
                  <td style={{ padding: '12px 15px' }}>
                    {car.fastestLap ? formatTime(car.fastestLap / 1000) : '--:--'}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" style={{ 
                  padding: '30px 15px',
                  textAlign: 'center',
                  color: '#666'
                }}>
                  No lap data available
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
      {/* Fullscreen button */}
      <button 
        onClick={toggleFullscreen}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          padding: '8px 16px',
          backgroundColor: '#333',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        {fullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
      </button>
    </div>
  );
};

export default Leaderboard;
