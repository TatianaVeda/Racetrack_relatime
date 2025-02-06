// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import '../index.css';

const socket = io('http://localhost:5000'); // Replace with your backend URL

const Leaderboard = () => {
  const [drivers, setDrivers] = useState([]);
  const [remainingTime, setRemainingTime] = useState(0);

  useEffect(() => {
    // listening for leaderboard updates
    socket.on('leaderboardUpdate', (data) => {

      const transformedDrivers = data.laps.map((lap) => ({
        name: lap.driver,
        car: lap.car,
        currentLap: lap.currentLap,
        fastestLapTime: lap.fastestLap,
        //remainingTime: calculateRemainingTime(lap),  // using helper function 
      }));

      const sortedDrivers = transformedDrivers.sort(
        (a,b) => a.fastestLapTime - b.fastestLapTime
      );

      setDrivers(sortedDrivers);
    });

    socket.on('timerUpdate', (time) => {
      setRemainingTime(time);
    });

    // cleanup on unmount (removes the listener when the component unmounts)
    return () => {
      socket.off('leaderboardUpdate');
      socket.off('timerUpdate');
    };
  }, []);

  return (
    <div>
      <h1>Leaderboard</h1>

      {/* Display the Race Timer */ }
      <div className="timer">
        <strong>Race Timer: </strong>
        {remainingTime > 0 ? `${remainingTime}s` : 'Race Finished'}
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Driver</th>
            <th>Car</th>
            <th>Current lap</th>
            <th>Fastest lap time (s)</th>
          </tr>
        </thead>
        <tbody>
          {drivers.map((driver, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{driver.name}</td>
              <td>{driver.car}</td>
              <td>{driver.currentLap}</td>
              <td>{driver.fastestLapTime.toFixed(2)}s</td> {/*  fastest lap time for each driver, rounded to 2 decimal places */}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;
