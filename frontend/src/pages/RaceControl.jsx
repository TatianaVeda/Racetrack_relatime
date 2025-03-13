//frontend/src/pages/RaceControl.jsx

import React, { useState, useEffect } from 'react';
//import axios from 'axios';
//import { createRaceControlRouter, startTimer } from '../backend/src/routes/raceControl';
import useTimer from '../hooks/useTimer.js';
import useRaceUpdates from '../hooks/useRaceUpdates';
//import '../index.css';
import socket from '../config/socket.js';

//const socket = io(process.env.REACT_APP_URL || "http://localhost:5000", process.env.REACT_APP_RACE_CONTROL_KEY); //server connect
//const socket = io("http://localhost:5000");
/* const socket = io(process.env.REACT_APP_URL || "http://localhost:5000", {
  transports: ["websocket", "polling"],
  withCredentials: true, // если сервер требует CORS
}); */
 

const RaceControl = () => {
    const [ setCurrentMode] = useState('Safe'); // Default race mode
    const { races = [], flagMode, currentRace, nextRace } = useRaceUpdates(); //updateRaceMode();
    console.log("Races data:", races);
    //const [races, setRaces] = useState([]); // storing race data
    const timer = useState(600); //useTimer();
    //const [currentRace, setCurrentRace] = useState(null);
    const setNextRace = useState(null);
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceEnded, setRaceEnded] = useState(false);
    const { raceTime, formattedRaceTime } = useTimer();

  /*   useEffect(() => {
      const API_URL = process.env.REACT_APP_URL || "http://localhost:5000";
      const ACCESS_KEY = process.env.REACT_APP_RACE_CONTROL_KEY;
      axios.get(`${process.env.REACT_APP_API_URL}/get-access-key`)
        .then((res) => {
          return axios.get(`${process.env.REACT_APP_URL}/race-control`, { 
            headers: { 'x-access-key': process.env.REACT_APP_RACE_CONTROL_KEY }
          });
        })
        .then((response) => {
          setRaces(response.data.races);
        })
        .catch((error) => {
          console.error('Error fetching race data:', error);
        });
    }, []);
 */
    useEffect(() => {
      console.log("flagMode changed:", flagMode);
      if (flagMode === 'Finish') {
        setRaceEnded(true);
        socket.emit('stop-timer');
        console.log("emitting Stop Timer")
      } else {
        // if raceMode changed  
        setRaceEnded(false);
      }
    }, [flagMode]); 

  useEffect(() => {
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
      setCurrentMode(data.mode);      
    });
  
    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
    });
  
    socket.on("leaderboardUpdated", (data) => console.log("Leaderboard:", data));
    socket.on("raceCompleted", (data) => console.log("Race Over:", data));
  
    return () => {
      socket.off('raceModeUpdate');
      socket.off('nextRaceActivated');
    };
  }, [setCurrentMode, setNextRace]);   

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

  const updateRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //'raceModeUpdate'send new mode to the server
        console.log(`Race mode changed to: ${mode}`); 
    }; 
    
  const startRace = () => {
      socket.emit('raceUpdated');
      setRaceInProgress(true);
      console.log("Race started!");
      const raceDuration = 600; // 10 minutes (600 seconds)
      socket.emit('start-timer', raceDuration); // Emit the 'start-timer' event
      socket.emit('start-lap-timer'); // Start the lap timer
    };

  const startNextRace = () => {
      socket.emit('transitionToNextRace');
      console.log("Next race is ready to go");
      setRaceInProgress(true);
      setRaceEnded(false);
      updateRaceMode('Danger');
      socket.emit('startTimer', 600);
  }; 
  
  return (
        <div>
          <h1>Race Control</h1>
          <div style={{ display: 'none' }}>{JSON.stringify(races, null, 2)}</div>
            {Array.isArray(races) && races.length > 0 ? (
              <div>
                <h3>Available Races:</h3>
                  {races.map((race) => (
                  <p key={race.id}>{race.sessionName}</p>
                  ))}
                </div>
              ) : (
            <p>No races available</p>
          )}
                <div style={{ 
                    width: '50px', 
                    height: '30px', 
                     ...getFlagStyle(flagMode) 
                }}></div>
            <p>Current Race Mode: {flagMode}</p> {/* currentMode */}
            <p>{raceTime > 0 ? "Race ongoing" : 'No Active Races'}</p>
            <strong>Race Timer: {formattedRaceTime}</strong>
            <br></br>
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


            {(!raceInProgress && !raceEnded) && (
                <button onClick={() => {
                startRace(); 
                //socket.emit('startTimer', 600); 
              }}>Start Race</button>      
             /*  <button onClick={startRace}>Start Race</button> */
            )}         
            
           {/*  {currentMode !== 'Finish'  && ( */}
           {(raceInProgress && !raceEnded) && ( 
            <div>  
            <p>Manage the race modes in real-time:</p>
          
            <button onClick={() => updateRaceMode('Safe')}>Safe</button>
            <button onClick={() => updateRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => updateRaceMode('Danger')}>Danger</button>
            <button onClick={() => updateRaceMode('Finish')}>Finish</button>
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