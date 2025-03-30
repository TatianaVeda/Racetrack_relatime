//RaceControl.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
import useTimer from '../hooks/useTimer.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
//import FrontDesk from  '../FrontDesk.jsx';
//import '../index.css';

//const socket = io(process.env.REACT_APP_RACE_CONTROL_KEY); //server connect

const RaceControl = () => {
    const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
    const [nextRace, setNextRace] = useState(null);
    const [flagMode, setFlagMode] = useState([]);
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    const [timer] = useState(600); //();
    const { races, currentRace } = useRaceUpdates();
    //const [currentRace, setCurrenttRace] = useState(null);
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceEnded, setRaceEnded] = useState(false);
    const timerValue = useTimer() ?? {}; // оператор nullish coalescing (?? {}), который подставляет пустой объект, если useTimer() вернёт null или undefined.
    const { raceTime, formattedRaceTime } = timerValue;
    const [setRaceTime] = useState(0);
    const [selectedRaceId, setSelectedRaceId] = useState(null);

    const availableRaces = races?.filter(race => race.status === 'pending') || [];
  
    const selectedRace = selectedRaceId 
      ? races?.find(race => race.id === selectedRaceId) 
      : null;
  
    useEffect(() => {    
    console.log("flagMode changed:", flagMode);
      if (flagMode === 'Finish') {
        setRaceEnded(true);
        if (currentRace?.id) {
        socket.emit('stop-timer', { raceId: currentRace?.id });
        }
        console.log("emitting Stop Timer")
      } else {
        // if raceMode changed  
        setRaceEnded(false);
      }
    }, [flagMode]); 
  
    /* useEffect(() => {  
      if (timer === 0 && raceInProgress) {
      setRaceEnded(true);
    }
  }, [timer, raceInProgress]); */
  
  useEffect(() => {       
    // Listen for race mode updates from the server

   /*  if (!socket.connected) {
      socket.connect();
      };  */

    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
      setFlagMode(data.mode);    
      setCurrentMode(data.mode);   
      });  
      
    socket.on('currentRaceUpdated', (currentRace) => {
      console.log("RaceControl received currentRaceUpdated:", currentRace);
      if (currentRace && currentRace.id) {
        setRaceInProgress(true);
      }
    });
  
    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
     }); 
    socket.on("leaderboardUpdated", (data) => console.log("Leaderboard:", data));
    socket.on("raceCompleted", (data) => console.log("Race Over:", data));
    

    socket.on("race-timer-update", (data) => {
      setRaceTime(data.timeRemaining || 0);
      setRaceInProgress(data.isRunning || false);
    });
    
    // Listen for race status updates
    socket.on("race-status-update", (data) => {
      if (data.status === "ended") {
        setRaceEnded(true);
        setRaceInProgress(false);
      } else if (data.status === "started") {
        setRaceInProgress(true);
        setRaceEnded(false);
      }
    });
    
    // Request initial race timer status
    socket.emit("get-timer-status");

  return () => {
      socket.off('raceModeUpdate'); // Cleanup on unmount
      socket.off('currentRaceUpdated'); 
      socket.off('nextRaceActivated');
      socket.off("leaderboardUpdated");
      socket.off("raceCompleted");
      socket.off("race-timer-update");
      socket.off("race-status-update");
    };
   }, [ setCurrentMode, setNextRace ]); 
      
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

   useEffect(() => {
    if (nextRace && !selectedRaceId && !raceInProgress) {
      setSelectedRaceId(nextRace.id);
    }
  }, [nextRace, selectedRaceId, raceInProgress]);
  
  // Handle race selection
  const handleSelectRace = (raceId) => {
    setSelectedRaceId(raceId);
  };
  
  // Handle race start
  const handleStartRace = () => {
    if (!accessKey) {
      alert("Access denied: No key provided");
      return;
    }
    
    if (!selectedRaceId) {
      alert("Please select a race to start");
      return;
    }
    
    console.log("Starting race with ID:", selectedRaceId);
    socket.emit("startRace", { raceId: selectedRaceId });
    setSelectedRaceId(null); // Clear selection after starting
  };
    
  const updateRaceMode = (mode) => {
    if (!accessKey) {
      alert("Access denied: No key provided");
      return;
    }
    
    socket.emit("updateRaceMode", { mode });
    setFlagMode(mode);
  };

  const handleFinishRace = (mode) => {
      currentMode === 'Finish'
      socket.emit('raceFinished', mode);
    }; 
    
  // const startRace = (raceId) => {
  //   if (!accessKey) {
  //     console.error("No access key provided");
  //     return;
  //   }
    
  //   if (!raceId) {
  //     console.error("No race ID provided");
  //     return;
  //   }
    
  //   console.log("Starting race with ID:", raceId);
  //   socket.emit("startRace", { raceId });
  // }; 

  // const startNextRace = () => {
  //     socket.emit('transitionToNextRace');
  //     console.log("Next race is ready to go");
  //     setRaceInProgress(true);
  //     setRaceEnded(false);
  //     updateRaceMode('Danger');
  //     socket.emit('startTimer', 600);
  // }; 
  
  useEffect(() => {
    console.log("RaceControl - Next race:", nextRace);
    console.log("RaceControl - Race in progress:", raceInProgress);
    console.log("RaceControl - Race ended:", raceEnded);
  }, [nextRace, raceInProgress, raceEnded]);

  return (
    <div className="race-control">
      <header>
        <h1>Race Control</h1>
      </header>
      
      <section className="race-status">
        <div className="flag-indicator" style={getFlagStyle(flagMode)}></div>
        <p>Current Race Mode: {flagMode}</p>
        <p>{raceTime > 0 ? "Race ongoing" : 'No Active Race'}</p>
        <strong>Race Timer: {formattedRaceTime}</strong>
      </section>
      
      {raceInProgress ? (
        <section className="current-race">
          <h2>Current Race</h2>
          {currentRace ? (
            <>
              <h3>{currentRace.sessionName}</h3>
              <div className="participants">
                <h4>Participants:</h4>
                <ul>
                  {currentRace.cars?.map((car, index) => (
                    <li key={index}>
                      Car #{car.number} — Driver: {car.driver || 'No driver'}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="race-controls">
                <h4>Race Controls:</h4>
                <div className="flag-buttons">
                  <button 
                    onClick={() => updateRaceMode('Safe')}
                    className={flagMode === 'Safe' ? 'active' : ''}
                  >
                    Safe
                  </button>
                  <button 
                    onClick={() => updateRaceMode('Hazard')}
                    className={flagMode === 'Hazard' ? 'active' : ''}
                  >
                    Hazard
                  </button>
                  <button 
                    onClick={() => updateRaceMode('Danger')}
                    className={flagMode === 'Danger' ? 'active' : ''}
                  >
                    Danger
                  </button>
                  <button 
                    onClick={() => updateRaceMode('Finish')}
                    className={flagMode === 'Finish' ? 'active' : ''}
                  >
                    Finish
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p>Race information not available</p>
          )}
        </section>
      ) : (
        <section className="upcoming-races">
          <h2>Available Races</h2>
          {availableRaces.length === 0 ? (
            <p>No races available to start</p>
          ) : (
            <div className="race-selection">
              {availableRaces.map(race => (
                <div 
                  key={race.id} 
                  className={`race-option ${selectedRaceId === race.id ? 'selected' : ''}`}
                  onClick={() => handleSelectRace(race.id)}
                >
                  <h3>{race.sessionName}</h3>
                  <p>Cars: {race.cars?.length || 0}</p>
                </div>
              ))}
              
              {selectedRaceId && (
                <div className="selected-race-details">
                  <h3>Selected Race: {selectedRace?.sessionName}</h3>
                  <div className="participants">
                    <h4>Participants:</h4>
                    <ul>
                      {selectedRace?.cars?.map((car, index) => (
                        <li key={index}>
                          Car #{car.number} — Driver: {car.driver || 'No driver'}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <button 
                    className="start-race-btn"
                    onClick={handleStartRace}
                  >
                    Start Race
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

// Helper function to format time
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
         
export default RaceControl;
