//NextRace.jsx
import React, { useEffect, useState } from 'react';
import socket from '../config/socket.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';


const NextRace = () => {
 // const [nextRace, setNextRace] = useState(null);
  const { currentRace, nextRace, flagMode  } = useRaceUpdates(); 


   useEffect(() => {
   // Listen for next race updates and flag mode
    socket.on('nextRaceActivated', ({ nextRace }) => {
      console.log('Next race activated:', nextRace);
    });
    socket.on('raceModeUpdate', ({ mode }) => {
      console.log('Race mode updated:', mode);
    }); 
    if (currentRace && nextRace && currentRace.id === nextRace.id) {
      console.warn("Current race and next race are the same:", currentRace);
    }

    return () => {
      socket.off('nextRaceActivated');
      socket.off('raceModeUpdate');
      };
    }, []);  
    
    if (!nextRace) {
      return <p>No next race available at the moment.</p>;
    }
   
  return  (
     <div>
      <h1>Race Management- Next Race</h1>

{/* Current Race Section */}
<div>
  <h2>Current Race</h2>
  {currentRace ? (
    <>
  <p><strong>Session Name:</strong> {currentRace.sessionName || 'Unnamed Race'}</p>
  <p><strong>Status:</strong> {currentRace.status}</p>
  <ul>
    {nextRace.cars?.map((car) => (
      <li key={car.number}>
        Car #{car.number} - Driver: {car.driver || 'N/A'}
      </li>
      ))}
    </ul>
  </>
  ) : (
    <p>No current race available.</p>
  )}
</div> 
   
     {/* Next Race Section */}
       {nextRace ? (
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
        ) : (
          <p>No next race available at the moment.</p>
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
