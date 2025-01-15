import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000'); // Replace with your backend URL

const NextRace = () => {
  const [race, setRace] = useState(null);

  useEffect(() => {
    // Listen for next race updates
    socket.on('nextRaceUpdate', (data) => {
      setRace(data);
    });

    // Cleanup on unmount
    return () => {
      socket.off('nextRaceUpdate');
    };
  }, []);

  return (
    <div>
      <h1>Next Race</h1>
      {race ? (
        <div>
          <p><strong>Date:</strong> {new Date(race.date).toLocaleString()}</p>
          <p><strong>Track:</strong> {race.track}</p>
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
