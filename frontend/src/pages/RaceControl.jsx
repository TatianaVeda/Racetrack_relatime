import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
import useTimer from '../hooks/useTimer.js';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
import {
  updateRaceSessions,
  changeRaceMode as changeRaceModeUtil,
  finishRace,
  endRaceSession as endRaceSessionUtil,
  transitionToNextRace,
  startRace as startRaceUtil
} from '../utils/raceSessionUtils.js';
const RaceControl = () => {
    const [nextRace, setNextRace] = useState(null);
    const [flagMode, setFlagMode] = useState(null); 
    const [currentMode, setCurrentMode] = useState(null);
    const { races, currentRace, setCurrentRace, flagMode: raceUpdatesFlagMode } = useRaceUpdates();
    const [raceInProgress, setRaceInProgress] = useState(false);
    const [raceFinished, setRaceFinished] = useState(false); // Race is in "Finish" mode
    const [raceSessionEnded, setRaceSessionEnded] = useState(false); // Race session is ended (cars returned)
    const timerValue = useTimer() ?? {}; 
    const { raceTime, formattedRaceTime } = timerValue;
    
    // Keep flagMode synchronized with the value from useRaceUpdates
    useEffect(() => {
      if (raceUpdatesFlagMode && !flagMode) {
        console.log('Setting initial flag mode from useRaceUpdates:', raceUpdatesFlagMode);
        setFlagMode(raceUpdatesFlagMode);
        setCurrentMode(raceUpdatesFlagMode);
      }
    }, [raceUpdatesFlagMode, flagMode]);
    
    useEffect(() => {    
      console.log("flagMode changed:", flagMode);
      if (flagMode === 'Finish') {
        console.log("Flag mode is Finish, forcing raceFinished state");
        setRaceFinished(true);
        setRaceInProgress(false);
        setRaceSessionEnded(false);
        
        // Explicitly stop the timer when flag mode changes to Finish
        socket.emit('stop-timer');
        console.log("Flag mode is Finish - emitting stop-timer");
      }
    }, [flagMode]); 
    
    // Add direct handler for initialRaceData to ensure flags are properly initialized
    useEffect(() => {
      socket.on('initialRaceData', (data) => {
        console.log('Received initialRaceData in RaceControl:', data);
        if (data.flagMode) {
          console.log('Setting flag mode from initialRaceData:', data.flagMode);
          setFlagMode(data.flagMode);
          setCurrentMode(data.flagMode);
        }
      });
      
      return () => {
        socket.off('initialRaceData');
      };
    }, []);
    
    useEffect(() => {       
      socket.on('raceModeUpdate', (data) => {
        console.log('Race mode updated:', data.mode);
        setFlagMode(data.mode);    
        setCurrentMode(data.mode); 
        
        // When mode changes to Finish, ALWAYS update race states accordingly
        if (data.mode === 'Finish') {
          console.log('Flag mode is Finish, forcing raceFinished state');
          setRaceFinished(true);
          setRaceInProgress(false);
          setRaceSessionEnded(false);
        }
      });  
      socket.on('currentRaceUpdated', (race) => {
        console.log('Current race updated:', race);
        if (race && race.id) {
          if (race.status === 'active' || race.isRunning) {
            console.log('Race is active, enabling race controls');
            setRaceInProgress(true);
            setRaceFinished(false);
            setRaceSessionEnded(false);
          } else if (race.status === 'finishing') {
            console.log('Race is finished, showing end race session button');
            setRaceFinished(true);
            setRaceInProgress(false);
          } else {
            console.log('Race is in status:', race.status);
          }
        } else {
          console.log('No current race available');
          setRaceInProgress(false);
          setRaceFinished(false);
        }
      });        
      socket.on('nextRaceActivated', (race) => {
        console.log('Next race activated:', race);
        setNextRace(race);
      }); 
      socket.on('leaderboardUpdate', (data) => {
        console.log("Leaderboard updated:", data);
      });
      socket.on('raceCompleted', (data) => {
        console.log("Race completed event received:", data);
        // The race state will be updated through currentRaceUpdated
        // which will set the finished state based on race.status
      });
      socket.on('raceSessionEnded', (data) => {
        console.log("Race session ended:", data);
        setRaceSessionEnded(true);
        setRaceFinished(false);
        setRaceInProgress(false);
      });
      socket.on('timer-finished', () => {
        console.log("Timer finished");
        setRaceFinished(true);
        // Don't automatically change race mode to Finish to avoid infinite loop
        // The server should already have set the mode to Finish
      });
      socket.on('raceStarted', (data) => {
        console.log('Race started event received:', data);
        setRaceInProgress(true);
        setRaceFinished(false);
      });
      return () => {
        socket.off('raceModeUpdate');
        socket.off('currentRaceUpdated'); 
        socket.off('nextRaceActivated');
        socket.off('leaderboardUpdate');
        socket.off('raceCompleted');
        socket.off('raceSessionEnded');
        socket.off('timer-finished');
        socket.off('raceStarted');
      }; 
    }, []); // Remove currentRace from dependency array to prevent re-establishing socket connections
    // Set up state synchronization with race data on component mount
    useEffect(() => {
      // Initialize race state based on current race
      if (currentRace) {
        console.log('Initializing race state from currentRace:', currentRace);
        
        // Set race as finished if flagMode is Finish REGARDLESS of race status
        if (flagMode === 'Finish') {
          console.log('Detected flagMode is Finish, showing end race session button');
          setRaceInProgress(false);
          setRaceFinished(true);
          setRaceSessionEnded(false);
        }
        // Otherwise, use race status
        else if (currentRace.status === 'active' || currentRace.isRunning) {
          console.log('Race is active, setting race in progress');
          setRaceInProgress(true);
          setRaceFinished(false);
          setRaceSessionEnded(false);
        }
        // Set race as finished if status is finishing
        else if (currentRace.status === 'finishing') {
          console.log('Race is in finishing state, showing end race session button');
          setRaceInProgress(false);
          setRaceFinished(true);
          setRaceSessionEnded(false);
          // Make sure flag mode matches
          setFlagMode('Finish');
          setCurrentMode('Finish');
        }
        else {
          console.log('Race is in status:', currentRace.status);
        }
      } else {
        // Reset race states if no current race
        console.log('No current race available, resetting states');
        setRaceInProgress(false);
        setRaceFinished(false);
        setRaceSessionEnded(false);
      }
    }, [currentRace, flagMode]);
    const getFlagStyle = (mode) => {
      switch (mode) {
        case 'Safe':
          return { backgroundColor: 'green' };
        case 'Hazard':
          return { backgroundColor: 'yellow' };
        case 'Danger':
          return { backgroundColor: 'red' };
        case 'Finish':
          return { 
            backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', 
            backgroundSize: 'cover',
          };
        default:
          return {};
      }
    }; 
    const updateRaceMode = (mode) => {
      changeRaceModeUtil(mode);
      setCurrentMode(mode);
      
      // Immediately update UI state when mode is changed to Finish
      if (mode === 'Finish') {
        console.log('Finish button pressed, immediately updating UI state');
        setRaceFinished(true);
        setRaceInProgress(false);
        setRaceSessionEnded(false);
        setFlagMode('Finish');
        
        // Make sure timer stops
        socket.emit('stop-timer');
        console.log('Emitting stop-timer event to stop race timer');
      }
    };
    const handleRaceFinish = () => {
      finishRace();
      setRaceFinished(true);
    };
    const handleEndRaceSession = () => {
      if (raceSessionEnded) {
        return;
      }
      endRaceSessionUtil();
      setRaceSessionEnded(true);
      setCurrentRace(null);
    };
    const startRace = () => {
      setRaceInProgress(true);
      updateRaceMode('Safe');
      console.log("Starting race...");
      startRaceUtil(600); // 10 minutes = 600 seconds
      if (currentRace) {
        const updatedRace = { ...currentRace, status: 'active', isRunning: true };
        setCurrentRace(updatedRace);
      }
    };
    const startNextRace = () => {
      transitionToNextRace();
      console.log("Next race is ready to go");
      setRaceInProgress(false);
      setRaceFinished(false);
      setRaceSessionEnded(false);
    }; 
    const handleFinishButton = () => {
      console.log('Finish button clicked directly');
      
      // First stop timer - multiple ways to ensure it stops
      socket.emit('stop-timer');
      socket.emit('timer-stopped');
      console.log('Stopping race timer with multiple events');
      
      // Immediately update UI state without waiting for server
      setRaceFinished(true);
      setRaceInProgress(false);
      setRaceSessionEnded(false);
      setFlagMode('Finish');
      setCurrentMode('Finish');
      
      // Wait a brief moment for timer to stop before sending race finished event
      setTimeout(() => {
        updateRaceMode('Finish');
        finishRace();
      }, 100);
    };
    return (
      <div style={{ padding: '20px', margin: '10px', fontFamily: 'Arial, sans-serif' }}>
        {/* Race status indicator */}
        <div style={{ 
          width: '100px', 
          height: '50px', 
          ...getFlagStyle(flagMode), 
          marginBottom: '20px',
          border: '1px solid black'
        }}></div>
        <p>Current Race Mode: {flagMode}</p>
        {/* Race timer */}
        {raceTime > 0 ? (
          <div>
            <p>Race in progress</p>
            <strong>Race Timer: {formattedRaceTime}</strong>
          </div>
        ) : (
          <p>No active race timer</p>
        )}
        <hr />
        {/* Current race info */}
        {currentRace ? (
          <div>
            <h3>Current Race: {currentRace.sessionName}</h3>
            {currentRace.cars && currentRace.cars.length > 0 ? (
              <div>
                <h4>Participants:</h4>
                <ul>
                  {currentRace.cars.map((car, index) => (
                    <li key={index}>
                      Car #{car.number} — Driver: {car.driver}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>No drivers assigned to this race</p>
            )}
          </div>
        ) : (
          <p>No current race available</p>
        )}
        <hr />
        {/* Race control buttons */}
        {/* Initial state - no race in progress */}
        {!raceInProgress && !raceFinished && currentRace && (
          <button 
            onClick={startRace}
            style={{ 
              padding: '10px 20px', 
              backgroundColor: 'green', 
              color: 'white', 
              border: 'none',
              fontSize: '16px',
              cursor: 'pointer'
            }}
          >
            Start Race
          </button>
        )}
        {/* Race in progress - show mode control buttons */}
        {raceInProgress && !raceFinished && (
          <div>  
            <h3>Race Control</h3>
            <p>Manage the race modes in real-time:</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => updateRaceMode('Safe')}
                style={{ backgroundColor: 'green', color: 'white', padding: '8px 16px' }}
              >
                Safe
              </button>
              <button 
                onClick={() => updateRaceMode('Hazard')}
                style={{ backgroundColor: 'yellow', color: 'black', padding: '8px 16px' }}
              >
                Hazard
              </button>
              <button 
                onClick={() => updateRaceMode('Danger')}
                style={{ backgroundColor: 'red', color: 'white', padding: '8px 16px' }}
              >
                Danger
              </button>
              <button 
                onClick={handleFinishButton}
                style={{ backgroundColor: 'black', color: 'white', padding: '8px 16px' }}
              >
                Finish
              </button>
            </div>
          </div>
        )} 
        {/* Race finished but session not ended */}
        {console.log("Render debug: raceFinished=", raceFinished, "raceSessionEnded=", raceSessionEnded)}
        {raceFinished && !raceSessionEnded && (
          <div>
            <h3>Race Finished</h3>
            <p>Wait for all cars to return to the pit lane, then end the race session.</p>
            <button 
              onClick={handleEndRaceSession}
              style={{ 
                padding: '10px 20px',
                backgroundColor: 'darkred',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              All Cars Returned - End Race Session
            </button>
          </div>
        )}
        {/* Debug info */}
        <div style={{ marginTop: '20px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
          <h4>Debug Info</h4>
          <ul style={{ listStyleType: 'none', padding: 0 }}>
            <li>Current Race: {currentRace ? `ID: ${currentRace.id}, Status: ${currentRace.status}` : 'None'}</li>
            <li>Race In Progress: {raceInProgress ? 'Yes' : 'No'}</li>
            <li>Race Finished: {raceFinished ? 'Yes' : 'No'}</li>
            <li>Race Session Ended: {raceSessionEnded ? 'Yes' : 'No'}</li>
            <li>Flag Mode: {flagMode}</li>
          </ul>
        </div>
        {/* Race session ended - show next race info */}
        {raceSessionEnded && nextRace && (
          <div>
            <h3>Race Session Ended</h3>
            <div>
              <h4>Next Race: {nextRace.sessionName}</h4>
              {nextRace.cars && nextRace.cars.length > 0 ? (
                <div>
                  <h5>Participants:</h5>
                  <ul>
                    {nextRace.cars.map((car, index) => (
                      <li key={index}>Car #{car.number} - Driver: {car.driver}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p>No drivers assigned to next race</p>
              )}
            </div>
            <button 
              onClick={startNextRace}
              style={{ 
                padding: '10px 20px',
                backgroundColor: 'blue',
                color: 'white',
                cursor: 'pointer',
                marginTop: '15px'
              }}
            >
              Prepare Next Race
            </button>
          </div>
        )}
        {/* No next race available */}
        {raceSessionEnded && !nextRace && (
          <div>
            <h3>All Races Completed</h3>
            <p>There are no more races scheduled.</p>
          </div>
        )}
      </div>     
    );
};
export default RaceControl;
