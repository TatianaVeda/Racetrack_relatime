// has to have information about cars, drivers, current lap, fastest lap, fastest time. 
// Cars should be sorted in the current leading order (fastest lap time). 

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import '../index.css';

//const socket = io('http://localhost:3000'); // Replace with your backend URL
const socket = io(process.env.REACT_APP_API_URL);//connect to server
const Leaderboard = () => {
  const [drivers, setDrivers] = useState([]);
<<<<<<< HEAD
  const [flagMode, setFlagMode] = useState('Safe');
=======
>>>>>>> origin/main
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

<<<<<<< HEAD
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    });


    // Cleanup on unmount removes the listener when the component unmounts)
    return () => {
      socket.off('leaderboardUpdate');
      socket.off('timerUpdate');
      socket.off('raceModeUpdate');
=======
    // cleanup on unmount (removes the listener when the component unmounts)
    return () => {
      socket.off('leaderboardUpdate');
      socket.off('timerUpdate');
>>>>>>> origin/main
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
       return { backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', // link to the chequered flag
       backgroundSize: 'cover',
       };
     default:
       return {};
     }
   };

  return (
    <div>
      <h1>Leaderboard</h1>

<<<<<<< HEAD
       <div style={{ 
          width: '50px', 
          height: '30px', 
          ...getFlagStyle(flagMode) 
        }}></div>{/* Display the Flag */ }
      <p>Current Flag Mode: {flagMode}</p>  
      
       {/* Display the Race Timer */ }
       <div className="timer">
        <strong>Race Timer: </strong>
        {remainingTime > 0 ? `${remainingTime}s` : 'Race Finished'}
      </div>     
      
=======
      {/* Display the Race Timer */ }
      <div className="timer">
        <strong>Race Timer: </strong>
        {remainingTime > 0 ? `${remainingTime}s` : 'Race Finished'}
      </div>

>>>>>>> origin/main
      <table className="table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Driver</th>
            <th>Car</th>
            <th>Current lap</th>
<<<<<<< HEAD
            <th>Fastest lap time</th>
=======
            <th>Fastest lap time (s)</th>
>>>>>>> origin/main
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
