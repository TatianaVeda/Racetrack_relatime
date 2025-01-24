// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import '../index.css';

const socket = io('http://localhost:3000'); // Replace with your backend URL

const Leaderboard = () => {
  const [drivers, setDrivers] = useState([]);

  useEffect(() => {
    // Listen for leaderboard updates
    socket.on('leaderboardUpdate', (data) => {
      setDrivers(data);
    });

    // Cleanup on unmount
    return () => {
      socket.off('leaderboardUpdate');
    };
  }, []);

  const [flagMode, setFlagMode] = useState('Safe');

  useEffect(() => {
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    });

    return () => socket.off('raceModeUpdate');
  }, []);

  return (
    <div>
      <h1>Leaderboard</h1>
      <p>Current Flag Mode: {flagMode}</p>
      <table className="table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Driver</th>
            <th>Car</th>
            <th>Current lap</th>
            <th>Fastest lap time</th>
            <th>Remaining time</th>
          </tr>
        </thead>        
        <tbody>
          {drivers.map((driver, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{driver.name}</td>
              <td>{driver.car}</td>
              <td>{driver.currentLap}</td>
              <td>{driver.fastestLapTime}s</td> {/* assuming fastestLapTime is in seconds */}
              <td>{driver.remainingTime}s</td> {/* assuming remainingTime is in seconds */}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;
