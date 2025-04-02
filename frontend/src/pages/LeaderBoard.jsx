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
  const [assigments, setAssigments] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [flagMode, setFlagMode] = useState([]);
 // const { races, currentRace, nextRace } = useRaceUpdates();
  //const [remainingTime, setRemainingTime] = useState(0);
  
  useEffect(() => {
    // listening for leaderboard updates
     socket.on('leaderboardUpdated', (data) => {
      console.log("Leaderboard Data Received:", data);

      const transformedDrivers = data.laps.map((lap) => ({
        car: lap.car,
        name: lap.driver,
        currentLap: lap.currentLap,
        fastestLapTime: lap.fastestLap,
        //remainingTime: calculateRemainingTime(lap),  // using helper function 
      }));

     /*  const sortedCars = transformedCars.sort(
        (a,b) => a.fastestLapTime - b.fastestLapTime
      ); */
      const sortedDrivers = transformedDrivers.sort(
        (a,b) => a.fastestLapTime - b.fastestLapTime
      );

      setDrivers(sortedDrivers); //setCars(sortedCars);
    }); 

      socket.on('timerUpdate', (time) => {
      setRemainingTime(time); 
    });

    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
       });

    // Cleanup on unmount removes the listener when the component unmounts)
    return () => {
      socket.off('leaderboardUpdated');
      socket.off('timerUpdate');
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
       return { backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', // link to the chequered flag
       backgroundSize: 'cover',
       };
     default:
       return {};
     }
   }; 
   console.log("Race Timer:", raceTime, formattedRaceTime);
  return (
    <div>
      <h1>Leaderboard</h1>
      
       <div style={{ 
          width: '50px', 
          height: '30px',
           ...getFlagStyle(flagMode), 
        }}></div>{/* Display the Flag */ }
      <p>Current Race Mode: {flagMode}</p>  

      {/* Display the Race Timer */ }
      <div className="timer">
      <p>{raceTime > 0 ? "Race ongoing" : 'No Active Races'}</p>
        <strong>Race Timer: {formattedRaceTime} </strong>
      {/*   {remainingTime > 0 ? `${remainingTime}s` : 'No Active Races'} */}
      </div>
      <table className="table">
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
       {/* {drivers.map((driver, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{driver.name}</td>
              <td>{driver.car}</td>
              <td>{driver.currentLap}</td>
              <td>{driver.fastestLapTime.toFixed(2)}s</td> 
           {currentRace.cars.map((car) => (
            <tr key={car.number}>
              <td>{index + 1}</td>
              <td>{car.number}</td>
              <td>{car.driver}</td>
              <td>{car.lapTime}</td>
              <td>{car.fastestLapTime.toFixed(2)}s</td> {  fastest lap time for each driver, rounded to 2 decimal places } 
            </tr>
          ))}*/}
        </tbody>
      </table>
    </div>
  );
};

export default Leaderboard;
