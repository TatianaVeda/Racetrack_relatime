//RaceControl.jsx

import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
<<<<<<< HEAD
/* import { createRaceControlRouter, startTimer } from '../backend/src/routes/raceControl'; */
import useTimer from '../hooks/useTimer';
//import useRaceUpdates from '../hooks/useRaceUpdates';
/* import '../src/styles/index.css'; */

//const socket = io(process.env.REACT_APP_RACE_CONTROL_KEY); //server connect
//const socket = io("http://localhost:5000");
//const socket = io(process.env.REACT_APP_API_URL);
const socket = io("http://localhost:5000", {
  transports: ["websocket", "polling"],
  withCredentials: true, // если сервер требует CORS
});


const RaceControl = () => {
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    //const { race, mode } = updateRaceMode();
    const timer = useTimer();
    const [currentRace, setCurrentRace] = useState(null);
    const [nextRace, setNextRace] = useState(null);
=======

const socket = io(process.env.REACT_APP_API_URL); //server connect

const RaceControl = () => {

    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
>>>>>>> origin/main

  useEffect(() => {
    // Listen for race mode updates from the server
    socket.on('raceModeUpdate', (data) => {
<<<<<<< HEAD
      console.log('Race mode updated:', data.mode);
      setCurrentMode(data.mode);      
    });
    socket.on('currentRaceUpdated', (race) => {
      setCurrentRace(race);
  });
    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
  });

    return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
    };
   }, []);
    const updateRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //'raceModeUpdate'send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    }; 
    
  const startRace = () => {
      //socket.emit('startTimer', 600);
      socket.emit("startRace");
      console.log("Race started!");
    };

  const startNextRace = () => {
      socket.emit('transitionToNextRace');
      console.log("Next race is ready to go");
  };
  //define flag color depending on mode
  const getFlagStyle = (mode) => {
=======
      setCurrentMode(data.mode);
      console.log('Race mode updated:', data.mode);
    });

    return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
    };
   }, []);

       //define flag color depending on mode
       const getFlagStyle = (mode) => {
>>>>>>> origin/main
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

<<<<<<< HEAD
=======
    const changeRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    };     
>>>>>>> origin/main
    return (
        <div>
            <h1>Race Control</h1>
                <div style={{ 
                    width: '50px', 
                    height: '30px', 
                     ...getFlagStyle(currentMode) 
                }}></div>
            <p>Current Race Mode: {currentMode}</p>
<<<<<<< HEAD
            <p>Race Timer: {timer} seconds</p>
            {/* current race info */}
            {currentRace && (
                <div>
                    <h3>Current Race Participants:</h3>
                    <ul>
                        {currentRace.drivers.map((driver, index) => (
                            <li key={index}>{driver.name} - {driver.car}</li>
                        ))}
                    </ul>
                </div>
            )}      
            <button onClick={startRace}>Start Race</button>
            {/* <button onClick={() => socket.emit('startTimer', 600)}>Start</button> */}
            
            <p>Manage the race modes in real-time:</p>
            {currentMode !== 'Finish' && (
          <>
            <button onClick={() => updateRaceMode('Safe')}>Safe</button>
            <button onClick={() => updateRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => updateRaceMode('Danger')}>Danger</button>
            <button onClick={() => updateRaceMode('Finish')}>Finish</button>
            </>
        )}
        { currentMode === 'Finish' && nextRace && (
          <div>
            <p>The race is finished.</p>
            <h3>Next Race Participants:</h3>
                    <ul>
                        {nextRace.drivers.map((driver, index) => (
                            <li key={index}>{driver.name} - {driver.car}</li>
                        ))}
                    </ul>
                    <button onClick={startNextRace}>Start Next Race</button>
                </div>            
              )} 
        </div>
      );
    };  
export default RaceControl;
=======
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
  
>>>>>>> origin/main
