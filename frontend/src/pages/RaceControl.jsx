//RaceControl.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import useTimer from '../hooks/useTimer.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
//import '../index.css';
import socket from '../config/socket.js';
import RaceFlag from '../pages/RaceFlag';
//const socket = io(process.env.REACT_APP_RACE_CONTROL_KEY); //server connect

const RaceControl = () => {
    const [flagMode, setFlagMode] = useState('Safe');
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    //const { currentRace, nextRace } = useRaceUpdates(); 
    const [timer, useTimer] = useState(600); //();
    const [ setCurrentRace] = useState(null);
    const [ setNextRace] = useState(null);
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceEnded, setRaceEnded] = useState(false);

 
     useEffect(() => {
     // const API_URL = process.env.REACT_APP_API_URL;
     // const ACCESS_KEY = process.env.REACT_APP_RACE_CONTROL_KEY;
      axios
        .get(`${process.env.REACT_APP_API_URL}/race-control`, {
            headers: { 'x-access-key': process.env.REACT_APP_RACE_CONTROL_KEY },
           })
        /* .then(() => {//response
          setRaces(response.data.races);
        })  */
        .catch((error) => console.error('Error fetching race data:', error));
    }, []);  
  
    useEffect(() => {
      if (flagMode === 'Finish') {
        setRaceEnded(true);
      } else {
        // if raceMode changed  
        setRaceEnded(false);
      }
    }, [flagMode]); 
    
   /*  useEffect(() => {
    if (timer === 0 && raceInProgress) {
      setRaceEnded(true);
    }
  }, [timer, raceInProgress]); */
  
  useEffect(() => {       
    // Listen for race mode updates from the server
     socket.on('raceModeUpdate', (data) => {
           flagMode(data.mode);
           //setCurrentRace(data.mode); 
      }); 
       
    socket.on('currentRaceUpdated', (race) => {
      //setCurrentRace(race);
  });
    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
  }); 
  //socket.on("leaderboardUpdated", (data) => console.log("Leaderboard:", data));
  socket.on("raceCompleted", (data) => console.log("Race Over:", data));
  
  return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
    };
   }, [/* setCurrentMode, setNextRace */]); 
   
    //define flag color depending on mode
   const getFlagStyle = () => {
    switch (flagMode) {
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
    
  const handleChangeMode = (mode) => {
        socket.emit('raceModeUpdate', mode); //'changeRaceMode'send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    }; 
    
  const startRace = () => {
      socket.emit('timerUpdate');
      socket.emit('raceUpdated');
      setRaceInProgress(true);
      console.log("Race started!");
      socket.emit('startTimer', 600);
    };

  const startNextRace = () => {
      socket.emit('transitionToNextRace');
      console.log("Next race is ready to go");
      setRaceInProgress(true);
      setRaceEnded(false);
      handleChangeMode('Danger');
      socket.emit('startTimer', 600);
  }; 
  
  return (
        <div>
            <h1>Race Control</h1>
           {/*  <div style={{ display: 'none' }}>{JSON.stringify(races, null, 2)}</div>
            {Array.isArray(races) && races.length > 0 ? (
              <div>
                <h3>Available Races:</h3>
                  {races.map((race) => (
                  <p key={race.id}>{race.sessionName}</p>
                  ))}
                </div>
              ) : (
            <p>No races available</p>
          )} */}
                <div style={{ 
                    width: '10px', 
                    height: '5px', 
                     ...getFlagStyle (flagMode), 
                }}></div>
            <p>Current Race Mode:{ flagMode}</p> {/* currentMode */}
            {/* <p>Race Timer: {timer} seconds</p> */}
           
            {/* current race info */}
            {currentRace && (
                <div>
                    <h3>Current Race Participants:</h3>
                    <ul>
                        {currentRace.cars?.map((car, index) => (
                            <li key={index}>
                              Car #{car.number} — Driver: {car.driver}</li>
                        ))}
                    </ul>
                </div>
            )}

            {(!raceInProgress && !raceEnded) && (
                <button onClick={() => {
                startRace(); 
                socket.emit('startTimer', 600); 
              }}>Start Race</button>      
             /*  <button onClick={startRace}>Start Race</button> */
            )}         
            
           {/*  {currentMode !== 'Finish'  && ( */}
           {(raceInProgress && !raceEnded) && ( 
            <div>  
            <p>Manage the race modes in real-time:</p>
          
            <button onClick={() => handleChangeMode('Safe')}>Safe</button>
            <button onClick={() => handleChangeMode('Hazard')}>Hazard</button>
            <button onClick={() => handleChangeMode('Danger')}>Danger</button>
            <button onClick={() => handleChangeMode('Finish')}>Finish</button>
            </div>
        )}

       {/*  { currentMode === 'Finish' && nextRace && ( */}
       {raceEnded && (  
          <div>
            <p>The race is finished.</p>
            {nextRace && (
            <div>
                <h3>Next Race Participants:</h3>
                 <ul>
                    {nextRace.drivers.map((driver, index) => (
                      <li key={index}>{driver.name} - {driver.car}</li>
                    ))}
                  </ul>
                </div>
               )}
            {/*   <button onClick={() => {
                startNextRace(); 
                 socket.emit('startTimer', 600); 
              }}>Start Next Race</button>  */}   
            <button onClick={startNextRace}>Start Next Race</button>
          </div>            
        )} 
      </div>
      );
    };  
    
export default RaceControl;
