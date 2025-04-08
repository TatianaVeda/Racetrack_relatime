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
    const [setNextRace] = useState(null);
    const [flagMode, setFlagMode] = useState([]);
    const [currentMode, setCurrentMode] = useState('Safe'); // Default race mode
    //const [timer] = useState(600); //();
    //const [races, setRaces] = useState([]);
    //const [currentRace, setCurrentRace] = useState([]);
    const { races, currentRace, nextRace } = useRaceUpdates();
    // Track the race state more precisely
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceEnded, setRaceEnded] = useState(false);
    const [raceFinalized, setRaceFinalized] = useState(false);
    //const timerValue = useTimer() ?? {}; // оператор nullish coalescing (?? {}), который подставляет пустой объект, если useTimer() вернёт null или undefined.
    //const { raceTime, formattedRaceTime } = timerValue; 
   const {formattedRaceTime, error, isRunning,  raceTime } = useTimer();
    //alternative - const { raceTime = 0, formattedRaceTime = '' } = useTimer() || {};
    //const { raceTime, isRunning, formattedRaceTime } = useTimer();  //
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
    if (flagMode === 'Finish') {
      setRaceEnded(true);
      // Only emit stop-timer if we were previously running
      if (raceInProgress) {
        socket.emit('stop-timer', { mode: 'Finish' });
        console.log("emitting Stop Timer");
        setRaceInProgress(false);
      }
      // Don't set raceFinalized here, it should be set only after user clicks "Finish Race" button
    } else if (flagMode) { // Only reset if we have a valid flag mode
      setRaceEnded(false);
      setRaceFinalized(false);
    }
  }, [flagMode, raceInProgress]);  
  
  // Add this synchronization function at the top of the component
  const syncRaceModeState = (mode) => {
    if (!mode) return;
    
    console.log(`Syncing UI with race mode: ${mode}`);
    setCurrentMode(mode);
    setFlagMode(mode);
    
    // Update other state variables based on mode
    if (mode === 'Finish') {
      setRaceEnded(true);
      setRaceInProgress(false);
    } else if (currentRace && currentRace.status === 'active') {
      setRaceInProgress(true);
      setRaceEnded(false);
    }
  };

  // Update the raceModeUpdate handler to use the sync function
  useEffect(() => {       
    // Listen for race mode updates from the server
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated from server:', data.mode);
      syncRaceModeState(data.mode);
    });  
      
    // Listen for race completion events
    socket.on('raceCompleted', (data) => {
      console.log('Race completed event received:', data);
      setRaceEnded(true);
      setRaceInProgress(false);
      setFlagMode('Finish');
      setCurrentMode('Finish');
    });
    
    // Listen for race start events
    socket.on('raceStarted', (data) => {
      console.log('Race started event received:', data);
      // Update local state
      setRaceInProgress(true);
      setRaceEnded(false);
      setRaceFinalized(false);
      setFlagMode('Safe');
      setCurrentMode('Safe');
    });

    return () => {
      socket.off('raceModeUpdate');
      socket.off('raceCompleted');
      socket.off('raceStarted');
      socket.off("leaderboardUpdated");
    };
  }, [currentRace]);
      
    // Update the race state management based on currentRace
    useEffect(() => {
        console.log("Current race changed:", currentRace);
        if (currentRace) {
            console.log("Processing race state update for race:", currentRace.id, "Status:", currentRace.status, "Mode:", currentRace.mode);
            
            // First, extract the mode to ensure all UI elements are in sync
            const mode = currentRace.mode || 'Safe';
            
            if (currentRace.status === 'active') {
                // For active races, check the mode first
                if (mode === 'Finish') {
                    // If mode is Finish, race should be shown as ended
                    console.log("Setting state for ACTIVE race with FINISH mode - auto-finalizing");
                    setCurrentMode('Finish');
                    setFlagMode('Finish');
                    setRaceInProgress(false);
                    setRaceEnded(true);
                    setRaceFinalized(true); // Always finalize races that are in Finish mode
                } else {
                    // Normal active race
                    console.log("Setting state for ACTIVE race with mode:", mode);
                    setCurrentMode(mode);
                    setFlagMode(mode);
                    setRaceInProgress(true);
                    setRaceEnded(false);
                    setRaceFinalized(false);
                }
            } else if (currentRace.status === 'completed') {
                // Completed race always shows as Finish mode
                console.log("Setting state for COMPLETED race");
                setCurrentMode('Finish');
                setFlagMode('Finish');
                setRaceInProgress(false);
                setRaceEnded(true);
                setRaceFinalized(true);
            } else if (currentRace.status === 'pending') {
                // Pending race - ready to start
                console.log("Setting state for PENDING race");
                setCurrentMode('Safe');
                setFlagMode(null);
                setRaceInProgress(false);
                setRaceEnded(false);
                setRaceFinalized(false);
            } else {
                // Unknown state
                console.log("Unknown race status:", currentRace.status);
                setCurrentMode('Safe');
                setFlagMode(null);
                setRaceInProgress(false);
                setRaceEnded(false);
                setRaceFinalized(false);
            }
        } else {
            // No current race
            console.log("No current race available");
            setCurrentMode('Safe');
            setFlagMode(null);
            setRaceInProgress(false);
            setRaceEnded(false);
            setRaceFinalized(false);
        }
    }, [currentRace]);
      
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
    
   // Add this helper function for flag button styles
   const getRaceModeButtonStyle = (mode, currentMode) => {
     const baseStyle = {
       padding: '8px 15px',
       color: 'white',
       border: 'none',
       borderRadius: '5px',
       cursor: 'pointer'
     };
     
     // Different background colors based on mode
     const modeColors = {
       'Safe': '#28a745',     // Green
       'Hazard': '#ffc107',   // Yellow
       'Danger': '#dc3545',   // Red
       'Finish': '#17a2b8'    // Blue
     };
     
     return {
       ...baseStyle,
       backgroundColor: currentMode === mode ? modeColors[mode] : '#6c757d', // Highlight if active
       fontWeight: currentMode === mode ? 'bold' : 'normal'
     };
   };

   // Update the race mode handler
   const handleModeChange = (mode) => {
     console.log(`Changing race mode to: ${mode}`);
     
     // Update local state immediately for responsive UI
     setCurrentMode(mode);
     setFlagMode(mode);
     
     // Emit the event to the server
     socket.emit('changeRaceMode', mode);
     
     // If mode is Finish, show the race completion UI
     if (mode === 'Finish') {
       setRaceEnded(true);
     }
   };

    const handleFinishRace = () => {
      console.log(`Finishing race with ID: ${currentRace.id}`);
      // Use this event to explicitly tell the server to mark the race as completed
      socket.emit('markRaceCompleted', { raceId: currentRace.id }); 
      
      // Set local state to show race is finished
      setRaceFinalized(true);
      setRaceEnded(true);
      setRaceInProgress(false);
      setCurrentMode('Finish');
      
      // After a short delay, clear the current race UI to show the next race section
      setTimeout(() => {
        console.log("UI transition: Showing next race section");
        if (nextRace) {
          console.log(`Next race available: ${nextRace.id}`);
        } else {
          console.log("No next race available");
        }
      }, 1500);
    }; 
    
  const startRace = () => {
    if (!currentRace) {
      console.error("No current race to start!");
      return;
    }
    
    console.log("Starting race:", currentRace.id);
    
    try {
      // Set local state to show race is in progress
      setRaceInProgress(true);
      setRaceEnded(false);
      setRaceFinalized(false);
      setCurrentMode('Safe');
      
      // Request race start from server
      socket.emit("startRace");
      
      console.log("Race start requested from server");
    } catch (error) {
      console.error("Error starting race:", error);
    }
  };

  const startNextRace = () => {
    console.log("Starting next race:", nextRace?.id);
    
    // Reset race state when starting a new race
    setRaceFinalized(false);
    setRaceEnded(false);
    setRaceInProgress(true); // Set to true immediately for better UI feedback
    setCurrentMode('Safe');
    
    try {
      // First transition to the next race
      socket.emit('transitionToNextRace');
      console.log("Next race transition requested");
      
      // Add a slight delay before trying to start the race
      setTimeout(() => {
        console.log("Sending startRace event");
        socket.emit('startRace');
        
        // Update UI state immediately regardless of server response
        console.log("Updating UI state for race start");
        setRaceInProgress(true);
      }, 1500); // Increased delay to ensure transition completes
    } catch (error) {
      console.error("Error starting next race:", error);
      // Reset UI state if there was an error
      setRaceInProgress(false);
    }
  };

  // Fix the infinite loop by using a ref to track first mount
  const initialSyncRef = React.useRef(false);

  // Modify the initial effect to force races with Finish mode to be completed 
  useEffect(() => {
    // Only run this sync on the first mount
    if (!initialSyncRef.current) {
      console.log("RaceControl component mounted - initial state sync");
      initialSyncRef.current = true;
      
      // Request current race data
      socket.emit('requestRaces');
      
      // Set a timeout to ensure we have the current race data before deciding what to do
      setTimeout(() => {
        if (currentRace && currentRace.mode === 'Finish' && currentRace.status === 'active') {
          console.log('Force completing race with Finish mode on mount');
          
          // Only send the markRaceCompleted event if we need to - avoid duplicate requests
          if (!raceFinalized) {
            socket.emit('markRaceCompleted', { raceId: currentRace.id });
          }
          
          // Update local state to match - this ensures UI is consistent
          setRaceInProgress(false);
          setRaceEnded(true);
          setRaceFinalized(true);
          setFlagMode('Finish');
          setCurrentMode('Finish');
        }
      }, 500);
    }
  }, [currentRace, raceFinalized]);

  // Add a debug effect to log important state
  useEffect(() => {
    console.log("=== CURRENT STATE ===");
    console.log("currentRace:", currentRace);
    console.log("raceInProgress:", raceInProgress);
    console.log("raceEnded:", raceEnded);
    console.log("raceFinalized:", raceFinalized);
    console.log("currentMode:", currentMode);
    console.log("flagMode:", flagMode);
  }, [currentRace, raceInProgress, raceEnded, raceFinalized, currentMode, flagMode]);

  // Separate function to check if the race is actually in progress
  const isActuallyInProgress = () => {
    return currentRace && 
           currentRace.status === 'active' && 
           raceInProgress && 
           currentRace.mode !== 'Finish';
  };

  // Add a helper function to get flag colors
  const getFlagColor = (mode) => {
    const colors = {
      'Safe': '#28a745', // Green
      'Hazard': '#ffc107', // Yellow
      'Danger': '#dc3545', // Red
      'Finish': '#17a2b8'  // Blue
    };
    
    return colors[mode] || colors['Safe'];
  };

  // Modify the return JSX to properly show race controls
  return (
    <div style={{ padding: '20px', margin: '10px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Race Control</h1>
      
      {/* Available Races: Show in a condensed format */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Available Races:</h3>
        {races.filter(race => race.status === "pending")
          .map(race => (
            <div key={race.id} style={{ 
              padding: '10px', 
              marginBottom: '10px', 
              border: '1px solid #ccc',
              borderRadius: '5px',
              backgroundColor: (nextRace && nextRace.id === race.id) ? '#e6f7ff' : 'white'
            }}>
              <h4>{race.sessionName} {(nextRace && nextRace.id === race.id) && ' (Next Race)'}</h4>
              
              {race.cars && race.cars.length > 0 ? (
                <ul>
                  {race.cars.map((car, idx) => (
                    <li key={idx}>Car #{car.number || car} — Driver: {car.driver || car}</li>
                  ))}
                </ul>
              ) : (
                <p><em>No cars assigned</em></p>
              )}
            </div>
          ))}
          
        {races.filter(race => race.status === "pending").length === 0 && (
          <p style={{ fontStyle: 'italic' }}>No pending races available</p>
        )}
      </div>
      
      {/* CONDITIONAL UI: Either show Next Race UI or Current Race UI, but not both */}
      {currentRace && currentRace.status === 'pending' ? (
        /* PENDING RACE UI: Show Start Race button */
        <div style={{
          marginTop: '20px',
          padding: '15px',
          borderRadius: '5px',
          backgroundColor: '#f0f8ff',
          border: '1px solid #b8daff'
        }}>
          <h3>Current Race: {currentRace.sessionName}</h3>
          <p>Race is ready to start:</p>
          <button 
            onClick={startRace}
            style={{
              padding: '10px 20px',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Start Race
          </button>
        </div>
      ) : !currentRace || currentRace.status === 'completed' ? (
        /* NEXT RACE UI: Only shown when no current race or race is completed */
        nextRace && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            borderRadius: '5px',
            backgroundColor: '#f0f8ff',
            border: '1px solid #b8daff'
          }}>
            <h3>Next Race: {nextRace.sessionName}</h3>
            <p>Ready to start the next race:</p>
            <button 
              onClick={startNextRace}
              style={{
                padding: '10px 20px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Start Next Race
            </button>
          </div>
        )
      ) : (
        /* ACTIVE RACE UI: Only shown when there's an active race */
        <div style={{ 
          marginTop: '20px',
          padding: '15px',
          borderRadius: '5px',
          border: '1px solid #ddd',
          backgroundColor: '#f8f8f8',
        }}>
          <h3>Current Race: {currentRace.sessionName}</h3>
          
          <div style={{ 
            width: '100px', 
            height: '50px', 
            backgroundColor: getFlagColor(currentRace.mode || 'Safe'),
            marginBottom: '10px'
          }}></div>
          
          <p><strong>Race Mode:</strong> {currentRace.mode || 'Safe'}</p>
          
          <p><strong>Status:</strong> Active {formattedRaceTime ? `(${formattedRaceTime} remaining)` : ''}</p>
          
          <p><strong>Participants:</strong></p>
          {currentRace.cars && currentRace.cars.length > 0 ? (
            <ul>
              {currentRace.cars.map((car, index) => (
                <li key={index}>Car #{car.number || car} — Driver: {car.driver || car}</li>
              ))}
            </ul>
          ) : (
            <p><em>No cars assigned</em></p>
          )}
          
          {/* Race flag controls - Only shown when race is active and not finalized */}
          {!raceFinalized && (
            <div style={{ marginTop: '15px' }}>
              <p><strong>Manage race flags:</strong></p>
              <div style={{ 
                display: 'flex', 
                gap: '10px',
                flexWrap: 'wrap',
                marginBottom: '15px'
              }}>
                <button
                  onClick={() => {
                    setCurrentMode('Safe');
                    socket.emit('changeRaceMode', 'Safe');
                  }}
                  style={{
                    padding: '8px 15px',
                    backgroundColor: currentMode === 'Safe' ? '#28a745' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Safe
                </button>
                <button
                  onClick={() => {
                    setCurrentMode('Hazard');
                    socket.emit('changeRaceMode', 'Hazard');
                  }}
                  style={{
                    padding: '8px 15px',
                    backgroundColor: currentMode === 'Hazard' ? '#ffc107' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Hazard
                </button>
                <button
                  onClick={() => {
                    setCurrentMode('Danger');
                    socket.emit('changeRaceMode', 'Danger');
                  }}
                  style={{
                    padding: '8px 15px',
                    backgroundColor: currentMode === 'Danger' ? '#dc3545' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Danger
                </button>
                <button
                  onClick={() => {
                    setCurrentMode('Finish');
                    setRaceEnded(true);
                    socket.emit('changeRaceMode', 'Finish');
                    
                    // Automatically finalize race after short delay
                    setTimeout(() => {
                      handleFinishRace();
                    }, 1500);
                  }}
                  style={{
                    padding: '8px 15px',
                    backgroundColor: currentMode === 'Finish' ? '#17a2b8' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Finish
                </button>
              </div>
            </div>
          )}
          
          {/* Lap Line Tracker section - hidden as per requirements */}
          
          {/* Finish confirmation - Only shown when race is in Finish mode */}
          {currentRace.mode === 'Finish' && !raceFinalized && (
            <div style={{
              padding: '10px',
              borderRadius: '5px',
              backgroundColor: '#ffe6e6',
              border: '1px solid #ffcccc',
              marginTop: '15px'
            }}>
              <p>Race has been flagged for completion. Click to confirm:</p>
              <button
                onClick={handleFinishRace}
                style={{
                  padding: '8px 15px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                Confirm Race Completion
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* No races message - only shown when there are no races at all */}
      {races.length === 0 && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          borderRadius: '5px',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb'
        }}>
          <p>No races are available. Please add races from the Front Desk.</p>
        </div>
      )}
    </div>
  );
};          
export default RaceControl;
