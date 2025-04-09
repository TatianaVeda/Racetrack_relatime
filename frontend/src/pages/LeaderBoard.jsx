// Leaderboard.jsx 
// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';
import socket from '../config/socket.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';
import '../styles/Leaderboard.css';
//const socket = io(process.env.REACT_APP_API_URL);//connect to server
const Leaderboard = () => {
  const { raceTime, formattedRaceTime } = useTimer();
  // const [assigments, setAssigments] = useState([]);
  // const [drivers, setDrivers] = useState([]);
 // const { races, currentRace, nextRace } = useRaceUpdates();
  //const [remainingTime, setRemainingTime] = useState(0);
  const { currentRace } = useRaceUpdates();
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [flagMode, setFlagMode] = useState(null);
  
  useEffect(() => {
    // Request initial leaderboard data
    socket.emit('requestLeaderboard');

    // listening for leaderboard updates
    socket.on('leaderboardUpdated', (data) => {
      console.log("Leaderboard Data Received:", data);
      if (Array.isArray(data)) {
        setLeaderboardData(data);
      }
    }); 

    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    });

    // Cleanup on unmount
    return () => {
      socket.off('leaderboardUpdated');
      socket.off('raceModeUpdate');
    };
  }, []);

  //define flag color depending on mode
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
      
      <div className="flag-display" style={{ 
        width: '50px', 
        height: '30px',
        ...getFlagStyle(flagMode), 
      }}></div>
      
      <p>Current Race Mode: {flagMode || 'No active mode'}</p>  

      <div className="timer">
        <p>{raceTime > 0 ? "Race ongoing" : 'No Active Races'}</p>
        <strong>Race Timer: {formattedRaceTime}</strong>
      </div>

      <table className="leaderboard-table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Car</th>
            <th>Driver</th>
            <th>Current lap</th>
            <th>Fastest lap time (s)</th>
          </tr>
        </thead>        
        <tbody>
          {leaderboardData.map((entry, index) => (
            <tr key={`${entry.car}-${entry.driver}`}>
              <td>{index + 1}</td>
              <td>{entry.car}</td>
              <td>{entry.driver}</td>
              <td>{entry.currentLap}</td>
              <td>{entry.fastestLap?.toFixed(2) || 'N/A'}</td>
            </tr>
          ))}
          {leaderboardData.length === 0 && (
            <tr>
              <td colSpan="5" className="no-data">No leaderboard data available</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;
