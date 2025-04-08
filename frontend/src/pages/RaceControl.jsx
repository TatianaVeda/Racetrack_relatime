//RaceControl.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
import useTimer from '../hooks/useTimer.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
//import '../index.css';

//const socket = io(process.env.REACT_APP_RACE_CONTROL_KEY); //server connect

const RaceControl = () => {
    const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
    //const [nextRace] = useState(null);
    const [flagMode, setFlagMode] = useState([]);
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    //const [timer] = useState(600); //();
    //const [races, setRaces] = useState([]);
    //const [currentRace, setCurrentRace] = useState([]);
    const { races, currentRace } = useRaceUpdates();
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceEnded, setRaceEnded] = useState(false);
    /* const timerValue = useTimer() ?? {}; // оператор nullish coalescing (?? {}), который подставляет пустой объект, если useTimer() вернёт null или undefined.
    const { raceTime, formattedRaceTime } = timerValue; */
    //alternative - const { raceTime = 0, formattedRaceTime = '' } = useTimer() || {};
    const { raceTime, isRunning, formattedRaceTime, error } = useTimer();  //
    const { nextRace } = useRaceUpdates();

    //console.log("Stored Access Key from localStorage:", localStorage.getItem("accessKey"));
    //console.log("Front Desk Key (state):", accessKey);
  
  /*  const handleSetAccessKey = (key) => {
    console.log("New Access Key Set:", key);
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
  };
  */  
     useEffect(() => {    
    console.log("flagMode changed:", flagMode);
      if (flagMode === 'Finish' && currentRace && !raceEnded) {
        setRaceEnded(true);
        socket.emit('stop-timer');
        console.log("emitting Stop Timer")
      // } else {
      //   setRaceEnded(false);
      }
    }, [flagMode, currentRace, raceEnded]);  
  
  useEffect(() => {       
    // Listen for race mode updates from the server

    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
      setFlagMode(data.mode);    
      setCurrentMode(data.mode);   
      });  
      
   /* socket.on('currentRaceUpdated', (updated) => {
      console.log("Current race updated:", updated);
      setRaces((prevRaces) =>
        prevRaces.map((race) =>
          race.id === updated.id ? { ...race, status: updated.status } : race
        )
      );
      setCurrentRace(updated || null);
    }); 
  
    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
     }); 
    socket.on("leaderboardUpdated", (data) => console.log("Leaderboard:", data));
    
    socket.on("raceCompleted", (data) => {
      if (!data || !data.raceId) {
        console.error("Invalid raceCompleted data:", data);
        return;
      }
      console.log("Race completed:", data);
      setRaces((prevRaces) => {
        if (!Array.isArray(prevRaces)) {
          console.error("Races is not an array:", prevRaces);
          return prevRaces;
        }
        prevRaces.map((race) =>
          race.id === data.raceId ? { ...race, status: 'completed' } : race
        );
    });
      setRaceEnded(true); // Mark the race as ended
    });  */
  
  return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
      //socket.off('currentRaceUpdated'); 
      socket.off('nextRaceActivated');
      socket.off("leaderboardUpdated");
      socket.off("raceCompleted");
      //socket.disconnect();
    };
   }, [ setCurrentMode]); 
      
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
    
   const updateRaceMode = (mode) => {
    console.log(`Race mode changed to: ${mode}`);
    if (currentRace) {
    socket.emit("changeRaceMode", { raceId: currentRace.id, mode });
    }        
  }; 

    const handleFinishRace = (() => {
      let sent = false;
      return (mode) => {
        if (!sent && currentRace && !raceEnded) {
          console.log(`Finishing race with mode: ${mode}`);
          socket.emit('raceFinished', mode);
          sent = true;
        }
      };
    })(); 
    
  const startRace = () => {
      //socket.emit('timerUpdate');
      const raceDuration = 600; // 10 minutes (600 seconds)
      if (!currentRace) {
        console.error("No current race to start!");
        return;
      } 
      socket.emit("startRace");
      //socket.emit('raceUpdated');
      //socket.emit('timer-update');
      setRaceInProgress(true);
      setRaceEnded(false);
      setFlagMode('Safe');
      setCurrentMode("Safe");
      console.log("Race started!");
      //socket.emit('startTimer', 600);
      
      //socket.emit('start-timer', raceDuration); // Emit the 'start-timer' event
      //socket.emit('start-lap-timer'); // Start the lap timer
    
      console.log("DEBUG Current Race:", currentRace);
    };

    const startNextRace = () => {
      if (currentRace) {
        console.warn("Can't start next race, current race is still active.");
        return;
      }
      if (!nextRace) {
        console.warn("No next race available to start.");
        return;
      }
    
      console.log("Emitting transitionToNextRace event");
      socket.emit('transitionToNextRace');
    
      setRaceInProgress(true);
      setRaceEnded(false);
      setFlagMode('Safe');
      setCurrentMode('Safe');
    
      socket.emit('start-timer', 600);
    };
    
  if (!currentRace) return null;
   
  // Array.isArray(races) &&
  return (
        <div style={{ padding: '20px', margin: '10px', fontFamily: 'Arial, sans-serif' }}>
           {/* {!accessKey ? (
                  <AccessKeyPrompt onAccessGranted={handleSetAccessKey} />
                ) : ( */}
                  
            <h1>Race Control</h1>
           <div style={{ display: 'none' }}>{JSON.stringify(races, null, 2)}
              </div>
            { races.length > 0 ? (
              <div>
                <h3>Available Races:</h3>
                  {races
                   .filter((race) => race.status !== "completed" && race.status !== "active")
                   .map((race) => (
                   <div key={race.id}>
                    <h4>{race.sessionName}</h4>
                   {race.cars && race.cars.length > 0 && (
                  <ul>
                     {race.cars.map((car, idx) => (
                    <li key={idx}>
                     Car #{car.number} — Driver: {car.driver || 'N/A'}
                   </li>
                     ))}
                     </ul>
                    )}
                  </div>
                  ))}                             
                </div>
              ) : (
            <p>No races available</p>
           )} 
                <div style={{ 
                    width: '100px', 
                    height: '50px', 
                     ...getFlagStyle (flagMode), 
                }}></div>
            <p>Current Race Mode:{flagMode}</p> {/* currentMode */}
           {<p>{isRunning ? `Race ongoing: ${raceTime} seconds remaining` : 'No Active Races'}</p>} 
             {/*<p>{raceTime > 0 ? "Race ongoing" : 'No Active Races'}</p>*/}
            <strong>Race Timer: {formattedRaceTime}</strong>
            <br />
          {/* current race info *//*  */}
          {console.log("Current Race Data:", currentRace)}
          { currentRace ? (   
                <div>
                    <h3>Current Race: {currentRace.sessionName} </h3>
                    {currentRace.cars && currentRace.cars.length > 0 ? (
                    <ul>
                    {currentRace.cars.map((car, index) => ( 
                      <li key={index}>
                        Car #{car.number} — Driver: {car.driver || 'N/A'}
                        </li>
                      ))}
                      </ul>
                 ) : (
                  <p>No current race available</p>
                  )}
            {/*</div> */}
            {(!raceInProgress && !raceEnded) && (
              <button onClick={startRace}>Start Race</button>      
            )}
            </div>
          ) : (
            <div>
              {currentRace ? (
  <div>
    <h2>Current Race: {currentRace.sessionName}</h2>
    {/* All buttons or flags */}
    <button onClick={() => changeRaceMode("Safe")}>Safe</button>
    <button onClick={() => changeRaceMode("Danger")}>Danger</button>
    <button onClick={() => changeRaceMode("Hazard")}>Hazard</button>
    <button onClick={() => changeRaceMode("Finish")}>Finish</button>
  </div>
) : (
              <p>No active race</p>
)}
              <button onClick={() => {
                console.log("Emitting transitionToNextRace event");
                socket.emit('transitionToNextRace');
              }}>
                Start Next Race
              </button>
            </div>
          )}
          
           {(raceInProgress && !raceEnded) && ( 
            <div>  
            <p>Manage the race modes in real-time:</p>
          
            <button onClick={() => updateRaceMode('Safe')}>Safe</button>
            <button onClick={() => updateRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => updateRaceMode('Danger')}>Danger</button>
            <button onClick={() => updateRaceMode('Finish')}>Finish</button>
            </div>
        )} 
       { currentMode === 'Finish' && raceEnded && (  
          <div>
          <p>The race is finished.</p> 
          {/*<button onClick={handleFinishRace}>Finish Race</button>*/}
             <button onClick={() => { 
              handleFinishRace('Finish'); 
                }}>Finish Race</button> 
            { nextRace && (
            <div>
                <h3>Next Race Participants:</h3>
                 <ul>
                    {nextRace.cars.map((car, index) => (
                      <li key={index}>{car.number} - {car.driver}</li>
                    ))}
                  </ul>
                </div>                
              )}                            
            {!currentRace && nextRace && (
  <button onClick={startNextRace}>Start Next Race</button>
)}

            </div> 
          )} 
      </div>     
      );
    };          
export default RaceControl;