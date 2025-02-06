//frontend/src/pages/RaceControl/RaceControl.jsx

import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io(process.env.REACT_APP_API_URL); //server connect

const RaceControl = () => {

    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode

  useEffect(() => {
    // Listen for race mode updates from the server
    socket.on('raceModeUpdate', (data) => {
      setCurrentMode(data.mode);
      console.log('Race mode updated:', data.mode);
    });

    return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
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

    const changeRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    };     
    return (
        <div>
            <h1>Race Control</h1>
                <div style={{ 
                    width: '50px', 
                    height: '30px', 
                     ...getFlagStyle(currentMode) 
                }}></div>
            <p>Current Race Mode: {currentMode}</p>
            <p>Manage the race modes in real-time:</p>
            {currentMode !== 'Finish' && (
          <>
            <button onClick={() => changeRaceMode('Safe')}>Safe</button>
            <button onClick={() => changeRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => changeRaceMode('Danger')}>Danger</button>
            <button onClick={() => changeRaceMode('Finish')}>Finish</button>
            </>
        )}
        {currentMode === 'Finish' && (
            <p>The race is finished. Waiting for the next session...</p>
        )}
        </div>
      );
    };
  
export default RaceControl;
  