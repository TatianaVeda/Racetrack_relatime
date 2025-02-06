//frontend/src/pages/NextRace.jsx

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

const NextRace = () => {
  const [race, setRace] = useState({
    sessionName: '',
    drivers: [],
  });

  useEffect(() => {
      socket.on('nextRaceUpdate', (data) => { //listen for next race updates
        console.log('Received nextRaceUpdate:', data);
        setRace(data.nextRace || null);
    });
   
    return () => {
      socket.off('nextRaceUpdate');
    };
  }, []);

  return (
    <div>
      <h1>Next Race</h1>
      {race ? (
        <div>
          <p><strong>Date:</strong> {race.startTime ? new Date(race.startTime).toLocaleString() : 'TBD'}</p>          
          <table>
            <thead>
              <tr>
                <th>Driver</th>
                <th>Car</th>
              </tr>
            </thead>
            <tbody>
              {race.drivers.map((driver, index) => (
                <tr key={index}>
                  <td>{driver.name}</td>
                  <td>{driver.car}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Information about next race is loading...</p>
      )}
    </div>
  );
};

export default NextRace;
