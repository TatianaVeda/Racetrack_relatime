// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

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

  return (
    <div>
      <h1>Leaderboard</h1>
      <table>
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
              <td>{driver.name}</td>
              <td>{driver.car}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;
