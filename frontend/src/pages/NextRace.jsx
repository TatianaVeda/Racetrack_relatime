//NextRace.jsx
import React, { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import socket from '../config/socket.js';
import RaceFlag from '../pages/RaceFlag';
//const socket = io(process.env.REACT_APP_API_URL); // Replace with your backend URL

const NextRace = () => {
  //const [races, setRaces] = useState(null);
  //const [nextRace, setNextRace] = useState(null);
  //const [flagMode, setFlagMode] = useState(null);
  const { races, flagMode, nextRace } = useRaceUpdates(); 
  if (!nextRace) {
    return <p>No next race yet</p>;
  }

  /* useEffect(() => {
    // Listen for next race updates
    socket.on('nextRaceUpdated', (race) => {
      setNextRace(race);
    });
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    }); 
    
    return () => {
      socket.off('nextRaceUpdated');
      socket.off('raceModeUpdate');
      };
    }, []);  */
  
  return  (
      <div>
        <h2>Next Race #{nextRace.id}</h2>
        <div style={{ 
                    width: '50px', 
                    height: '30px', 
                     ...flagMode, 
                }}></div>
     <section style={{ border: '2px solid green', padding: '15px' }}>
      <p>Drivers and assigned cars:</p>
       <table>
            <thead>
              <tr>
                <th>Car</th>
                <th>Driver</th>
              </tr>
            </thead>
            <tbody>
            {nextRace.cars?.map((car, index) => (
                <tr key={index}>
                  <td> Car #{car.number}</td>
                  <td> Driver: {car.driver || 'N/A'}</td>
                </tr>
              ))}            
            </tbody>
          </table> 
          </section>
                
    {flagMode === 'Finish' && (
      <>
        <p style={{ color: 'blue' }}>
        Race session finished. Please proceed to the paddock.
        </p>
      </>
     )}
     </div> 
    );
}

export default NextRace;
   
   // If race finished, displays message about proceed to the paddock 
  
/*     <div>
      <h1>Next Race</h1>
      {race ? (
        <div>
          <p><strong>Date:</strong> {new Date(race.date).toLocaleString()}</p>
          <ul>
      {nextRace.drivers.map((driver, index) => (
        <li key={index}>
          {driver}{' '}
          {nextRace.cars && nextRace.cars[driver]
            ? `- ${nextRace.cars[driver]}`
            : ''}
        </li>
      ))}
    </ul>
        </div>
      ) : (
        <p>Information about next race is loading...</p>
      )}
    </div> */