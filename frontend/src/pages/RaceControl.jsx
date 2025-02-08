//frontend/src/pages/RaceControl.jsx

import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import useTimer from '../hooks/useTimer';

const socket = io(process.env.REACT_APP_API_URL);

const RaceControl = () => {
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    const timer = useTimer();
    const [currentRace, setCurrentRace] = useState(null);
    const [nextRace, setNextRace] = useState(null);

    useEffect(() => {
      axios
        .get(`${process.env.REACT_APP_API_URL}/race-control`, {
          headers: { 'x-access-key': process.env.REACT_APP_RACE_CONTROL_KEY },
        })
        .then((response) => {
          console.log('Races fetched:', response.data.races);
        })
        .catch((error) => {
          console.error('Error fetching race data:', error);
        });
    }, []);

  useEffect(() => {
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
      setCurrentMode(data.mode);
      console.log('Race mode event received with data:', data);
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
    
   useEffect(() => {
    console.log('currentMode updated:', currentMode);
  }, [currentMode]);

  const getFlagStyle = (mode) => { //define flag color depending on mode
    console.log('getFlagStyle called with mode:', mode);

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

  const updateRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //'raceModeUpdate'send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    }; 
    
  const startRace = () => {
      socket.emit('timerUpdate');
      socket.emit('raceUpdated');
      console.log("Race started!");
    };

  const startNextRace = () => {
      socket.emit('transitionToNextRace');
      console.log("Next race is ready to go");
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
            <p>Race Timer: {timer} seconds</p>          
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
            <button onClick={() => {
                startRace(); 
                socket.emit('startTimer', 600);
              }}>Start Race</button>      
                       
            
            {currentMode !== 'Finish'  && (
            <>  
            <p>Manage the race modes in real-time:</p>
          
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
