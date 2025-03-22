//NextRace.jsx
import React, { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import { socket } from '../config/socket.js';
//const socket = io(process.env.REACT_APP_API_URL); // Replace with your backend URL

const NextRace = () => {
 // const [nextRace, setNextRace] = useState(null);
  //flagMode,const [flagMode, setFlagMode] = useState(null);
   const {  nextRace } = useRaceUpdates(); 


   useEffect(() => {
   // Listen for next race updates
    socket.on('nextRaceActivated', (nextRace) => {
      //getNextRace(nextRace);
    });
    socket.on('raceModeUpdate', (data) => {
     // setFlagMode(data.mode);
    }); 
    
    return () => {
      socket.off('nextRaceActivated');
      socket.off('raceModeUpdate');
      };
    }, []);  
    if (!nextRace) {
    return <p>No next race yet</p>;
  }
  
  
  return  (
     <div>
      <h1>Next Race</h1>
      {nextRace ? (
        <div>
          <p><strong>Date:</strong> {new Date(nextRace.date).toLocaleString()}</p>
          <ul>
      {nextRace.cars.map((car, index) => (
        <li key={index}>
          {car.driver}{' '}
          {car.number && car.driver}
           ? `- ${car.number} - ${car.driver}`
            : ''          
        </li>
      ))}
    </ul>
        </div>
      ) : (
        <p>Information about next race is loading...</p>
      )}
   
  <div>
        <h2>Next Race #{nextRace}</h2>
        <div style={{ 
                    width: '50px', 
                    height: '30px', 
                  /*    ...flagMode,  */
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
                
  {/*   { flagMode === 'Finish'  && ( */}
      <>
        <p style={{ color: 'blue' }}>
        Race session finished. Please proceed to the paddock.
        </p>
      </>
     {/* ) */}
     </div> 
    </div>
  );
};

  export default NextRace;
   
   /* // If race finished, displays message about proceed to the paddock 
  
    <div>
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