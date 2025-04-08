// LapLineTracker.jsx
import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';

console.log("LapLineTracker loaded");

const LapLineTracker = () => { //isLapRunning
    const { currentRace, races } = useRaceUpdates();
    const [laps, setLaps] = useState({}); //stored laps per car
    //const [showButtons, setShowButtons] = useState(false); 
    const [isLapRunning, setIsLapRunning] = useState(false);
    const { isRunning } = useTimer(currentRace);
    
    // Try to auto-set started race from status "started" or "active"
    useEffect(() => {
      if (!currentRace && races.length > 0) {
          console.log("No currentRace found, checking for a started/active race...");
          const started = races.find(race => race.status === "active");
        if (started) {          
          console.log("Found a started/active race:", started);
          socket.emit("currentRaceUpdated", started);
          //socket.emit('currentRaceUpdated', races[0]);
        }
      }
    }, [races, currentRace]);

  //   useEffect(() => {
  //     const debugTimerEvent = (data) => {
  //       console.log("TIMER EVENT RECEIVED:", data);
  //       setDebugInfo(prev => ({
  //         ...prev, 
  //         lastTimerEvent: data,
  //         timerEventTime: new Date().toISOString()
  //       }));
  //       setIsLapRunning(data.isRunning);
  //     };
  
  //   socket.on("timer-update", debugTimerEvent);
  
  //   return () => {
  //     socket.off("timer-update", debugTimerEvent);
  //   };
  // }, []);    

    // Socket event listeners
    useEffect(() => {
      // const handleInitialRaceData = (data) => {
      //   if (data?.currentRace && (data.currentRace.status === "active")) {
      //     console.log("initialRaceData with started/active race:", data.currentRace);
      //     //setCurrentRace(data.currentRace);
      //     socket.emit("currentRaceUpdated", data.currentRace);
      //   }
      // };
        
    const handleTimerUpdate = (data) => {
      console.log("TIMER EVENT RECEIVED in LapLineTracker:", data);
      
      // Accept any format of timer update
      //const isRunning = data.isRunning || data.isRunning || false;
      
      setIsLapRunning(data.isRunning);
      console.log("Setting isLapRunning to:", isRunning);
      
      // setDebugInfo(prev => ({
      //   ...prev,
      //   lastTimerEvent: data,
      //   timerEventTime: new Date().toISOString(),
      //   isLapRunning: isRunning
      // }));
    };

    const handleRaceFinished = () => {
      console.log("Race finished, disabling lap buttons.");
      setIsLapRunning(false);
      //setShowButtons(false);
    };
    const handleLeaderboardUpdated = (data) => {
      console.log("Leaderboard Updated:", data);
      if (Array.isArray(data?.entries)) {
        const lapData = {};
        data.entries.forEach((entry) => {
          lapData[entry.car] = entry.currentLap;
        });
        setLaps(lapData);
      }
    };

    //socket.on("initialRaceData", handleInitialRaceData);
    socket.on("timer-update", handleTimerUpdate);
    socket.emit("get-timer-status");
    socket.on("raceFinished", handleRaceFinished);
    socket.on("leaderboardUpdated", handleLeaderboardUpdated);
    
    return () => {
      //socket.off("initialRaceData", handleInitialRaceData);
      //socket.off("timer-update", handleTimerUpdate);
      socket.off("raceFinished", handleRaceFinished);
      socket.off("leaderboardUpdated", handleLeaderboardUpdated);
      socket.off("timer-update");
      };
    }, []);
    
    const showLapButtons =
    currentRace &&
  ((currentRace.status === "active") || (currentRace.status === "pending")) &&
    isLapRunning && isRunning;

    const handleLapCompleted = (carNumber, driver) => { //lap completed event
        console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);

        socket.emit('lapCompleted', {
            raceId: currentRace.id,
            car: carNumber,
            driver,
            lapTime: Date.now() //timestamp
        });

        setLaps((prev) => ({
            ...prev,
            [carNumber]: (prev[carNumber] || 0) + 1,
        }));
    };

    // Add this to your LapLineTracker.jsx component:

const forceTimerStart = () => {
  console.log("Force starting timer");
  socket.emit("force-start-timer", { duration: 600 });
};

<button 
  onClick={forceTimerStart}
  style={{
    margin: "10px",
    padding: "10px",
    background: "purple",
    color: "white",
    border: "none",
    borderRadius: "5px"
  }}
>
  Force Start Timer
</button>

    // UI before race starts
    if (!currentRace || currentRace.status !== "active") {
      console.log("No active race or race is completed.");
      return <div>No active race. Waiting for next race...</div>;
    }

     if (!showLapButtons) {
      console.log("Race not running or timer inactive — hiding buttons");
      return (
        <div style={{ padding: "20px", textAlign: "center" }}>
          <h2>Lap Line Tracker</h2>
          <h3>Current Race: {currentRace?.sessionName || "No race selected"}</h3>
          <p style={{ fontSize: "18px", fontWeight: "bold", color: "red" }}>
          Waiting for race to start...
          </p>
        </div>
      );
    }  
  
    // UI after race has started
    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Lap Line Tracker</h2>
            <h3>Current Race: {currentRace.sessionName}</h3>

            <div style={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {currentRace.cars.map((car) => (
                    <button
                        key={car.number}
                        onClick={() => handleLapCompleted(car.number, car.driver)}
                        disabled={!currentRace} //disable button if no race
                        style={{
                            fontSize: '20px',
                            padding: '20px',
                            background: '#008CBA',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            borderRadius: '10px',
                            opacity: currentRace ? 1 : 0.5, //dim button if no race
                        }}
                    >
                        {`Car #${car.number} - ${car.driver}`}
                        <br />
                        {`Laps: ${laps[car.number] || 0}`}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default LapLineTracker;