//NextRace.jsx
import React, { useEffect, useState } from 'react';
import socket from '../config/socket.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';


const NextRace = () => {
 // const [nextRace, setNextRace] = useState(null);
  //flagMode,const [flagMode, setFlagMode] = useState(null);
   const { currentRace, nextRace, races, flagMode  } = useRaceUpdates(); 


   useEffect(() => {
   // Listen for next race updates and flag mode
    socket.on('nextRaceActivated', (nextRace) => {
      console.log('Next race activated:', nextRace);
    });
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
    }); 
    
    return () => {
      socket.off('nextRaceActivated');
      socket.off('raceModeUpdate');
      };
    }, []);  
    
/*   if (!nextRace) {
    return <p>No next race yet</p>;
  } */
    if (!currentRace) {
      return <p>Information about current and next race is loading...</p>;
    }
   
  return  (
     <div>
      <h1>Race Management- Next Race</h1>

{/* Current Race Section */}
<div>
  <h2>Current Race</h2>
  <p><strong>Session Name:</strong> {currentRace.sessionName || 'Unnamed Race'}</p>
  <p><strong>Status:</strong> {currentRace.status}</p>
  <ul>
    {currentRace.cars?.map((car) => (
      <li key={car.number}>
        Car #{car.number} - Driver: {car.driver || 'N/A'}
      </li>
    ))}
  </ul>
</div> 
   
     {/* Next Race Section */}
       {nextRace && (
        <div style={{  border: '2px solid green',
                    padding: '15px',
                    /*width: '50px', 
                    height: '30px', 
                      ...flagMode,  */
                }}>
          <h2>Next Race #{nextRace.id}</h2>
          <p><strong>Session Name:</strong> {nextRace.sessionName || 'Unnamed Race'}</p>
          <p><strong>Status:</strong> {nextRace.status}</p>          
          <ul>
            {nextRace.cars?.map((car) => (
                <li key={car.number}>
                Car #{car.number} - Driver: {car.driver || 'N/A'}
              </li>
            ))}
          </ul>
        </div>
      )}
                
   { flagMode === 'Finish' && (
      <>
        <p style={{ fontSize: "18px", padding: "20px", fontWeight: "bold", color: "red" }}>
        Race session finished. Please proceed to the paddock.
        </p>
      </>
     )}
     </div> 
   );
};

export default NextRace;
   
   {/* // If race finished, displays message about proceed to the paddock 
  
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
    </div> */}