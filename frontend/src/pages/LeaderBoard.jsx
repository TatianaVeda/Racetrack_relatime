// Leaderboard.jsx 
// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';
import socket from '../config/socket.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';
import '../index.css';
//const socket = io(process.env.REACT_APP_API_URL);//connect to server
const Leaderboard = () => {
  const { raceTime, formattedRaceTime } = useTimer();
  const [drivers, setDrivers] = useState([]);
  const [flagMode, setFlagMode] = useState('Safe');
  const { currentRace } = useRaceUpdates();
  
  useEffect(() => {
    // Listen for leaderboard updates
    socket.on('leaderboardUpdated', (data) => {
      console.log('Leaderboard updated:', data);
      if (Array.isArray(data)) {
        // Sort drivers by fastest lap time (null values last)
        const sortedDrivers = [...data].sort((a, b) => {
          // If no fastest lap, sort by current lap count
          if (!a.fastestLap && !b.fastestLap) return b.currentLap - a.currentLap;
          if (!a.fastestLap) return 1;
          if (!b.fastestLap) return -1;
          return parseFloat(a.fastestLap) - parseFloat(b.fastestLap);
        });
        
        setDrivers(sortedDrivers);
      }
    });
    
    // Listen for race mode updates
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data);
      if (data && data.mode) {
        setFlagMode(data.mode);
      }
    });
    
    // Request initial leaderboard data
    socket.emit('requestLeaderboard');
    
    // Cleanup on unmount
    return () => {
      socket.off('leaderboardUpdated');
      socket.off('raceModeUpdate');
    };
  }, []);
  
  // Define flag color based on mode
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
        return {};
    }
  };
  
  return (
    <div className="leaderboard-container">
      <h1>Leaderboard</h1>
      
      {/* Display the current race flag */}
      <div className="flag-container">
        <div 
          className="flag" 
          style={{ 
            width: '60px', 
            height: '40px',
            ...getFlagStyle(flagMode), 
          }}
        />
        <p className="flag-mode">Race Mode: {flagMode}</p>
      </div>
      
      {/* Display the Race Timer */}
      <div className="timer">
        <strong>Race Timer: {formattedRaceTime}</strong>
      </div>
      
      {/* Display the leaderboard table */}
      {drivers.length > 0 ? (
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>Position</th>
              <th>Car #</th>
              <th>Driver</th>
              <th>Laps</th>
              <th>Fastest Lap</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver, index) => (
              <tr key={`${driver.car}-${driver.driver}`}>
                <td>{index + 1}</td>
                <td>{driver.car}</td>
                <td>{driver.driver}</td>
                <td>{driver.currentLap}</td>
                <td>
                  {driver.fastestLap ? `${driver.fastestLap}s` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="no-data">No race data available</p>
      )}
    </div>
  );
};

export default Leaderboard;
