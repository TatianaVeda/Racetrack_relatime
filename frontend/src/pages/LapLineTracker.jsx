// LapLineTracker.jsx
import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';

console.log("LapLineTracker loaded");

console.log("LapLineTracker loaded");

const LapLineTracker = () => {
  const { races, currentRace, setCurrentRace, dataLoaded } = useRaceUpdates();
  const [laps, setLaps] = useState({});
  //const [showButtons, setShowButtons] = useState(false);
  const [isLapRunning, setIsLapRunning] = useState(false);
  const [previousRaceId, setPreviousRaceId] = useState(null);
  
  // Try to auto-set started race from list
  useEffect(() => {
    if (!currentRace && races.length > 0) {
      const started = races.find(r => r.status === "started");
      if (started) {
        console.log("initialRaceData with started race:", started);
        setCurrentRace(started);
        socket.emit("raceUpdated", started); 
        socket.emit("currentRaceUpdated", started);
      }
    }
  }, [races, currentRace, setCurrentRace]);

  // Socket event listeners
  useEffect(() => {
    socket.on("initialRaceData", (data) => {
      if (data?.currentRace?.status === "started") {
        //console.log("initialRaceData with started race:", data.currentRace);
        setCurrentRace(data.currentRace);
        localStorage.setItem('currentRace', JSON.stringify(data.currentRace));
      }
    });

    // socket.on("lapTimerStarted", () => {
    //   console.log("Lap Timer Started");
    //   setShowButtons(true);
    // });

    // socket.on("lapTimerStopped", () => {
    //   console.log("Lap Timer Stopped");
    //   setShowButtons(false);
    // });

    //more accurate replacement for the current lapTimerStarted/lapTimerStopped listeners:
    socket.on("timer-update", (data) => {
      console.log("Timer update received:", data);
      setIsLapRunning(data.isRunning);
    });
  
    socket.on("currentRaceUpdated", (race) => {
      console.log("Race update received:", race);
      if (race?.status === 'finished') {
        setIsLapRunning(false);
        setLaps({});
      } else if (race?.status === 'started') {
        setIsLapRunning(true);
      }
    });    

    socket.on("raceFinished", () => {
      console.log("Race finished event received");
      setIsLapRunning(false);
      setLaps({});
    });

    socket.emit("get-timer-status");

    // socket.on("leaderboardUpdated", (data) => {
    //   console.log('Leaderboard Updated:', data);
    //   if (Array.isArray(data?.entries)) {
    //     const lapData = {};
    //     data.entries.forEach(entry => {
    //       lapData[entry.car] = entry.currentLap;
    //     });
    //     setLaps(lapData);
    //   } else {
    //     console.error("Expected leaderboard 'entries' array, received:", data);
    //   }
    // });    

    return () => {
      socket.off("initialRaceData");
      // socket.off("lapTimerStarted");
      // socket.off("lapTimerStopped");
      socket.off("timer-update");
      socket.off("currentRaceUpdated");
      socket.off("raceFinished");
      //socket.off("leaderboardUpdated");
    };
  }, []);

  // useEffect(() => {
  //   console.log("DEBUG: currentRace?.status =", currentRace?.status);
  //   console.log("DEBUG: isLapRunning =", isLapRunning);
  
  //   if (currentRace?.status === "started" && isLapRunning) {
  //     console.log("Race is started and timer running — showing buttons");
  //     setShowButtons(true);
  //   } else {
  //     console.log("Race not running or timer inactive — hiding buttons");
  //     setShowButtons(false);
  //   }
  // }, [currentRace, isLapRunning]);
  
  useEffect(() => {
    if (currentRace?.id !== previousRaceId) {
      console.log("New race detected, resetting laps");
      setLaps({});
      setPreviousRaceId(currentRace?.id || null);
    }
  }, [currentRace]);

  const handleLapCompleted = (carNumber, driver) => {
    //console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
    socket.emit("lapCompleted", {
      raceId: currentRace.id,
      car: carNumber,
      driver: "",
      lapTime: Date.now(),
    });
    setLaps(prev => ({
      ...prev,
      [carNumber]: (prev[carNumber] || 0) + 1
    }));
    console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
  };

  useEffect(() => {    
    socket.on("nextRaceActivated", (nextRace) => {
      console.log("Next race activated:", nextRace);
      setLaps({});      
    });
  
    return () => {
      socket.off("nextRaceActivated");
    };
  }, []);  
  
  // UI before race starts
  if (!currentRace || currentRace.status !== 'started' || !isLapRunning) {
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
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h2>Lap Line Tracker</h2>
      <h3>Current Race: {currentRace.sessionName}</h3>
      <div style={{
        display: "grid",
        gap: "10px",
        gridTemplateColumns: "repeat(2, 1fr)"
      }}>
        {Array.isArray(currentRace?.cars) && currentRace.cars.map((car, index) => (
          <div key={index} className="lap-button">
            <p>Car {index + 1}</p>
            <p>Laps: {laps[car?.number] || 0}</p>
            <button
              onClick={() => car?.number && handleLapCompleted(car.number, car.driver)}
              style={{
                fontSize: "20px",
                padding: "20px",
                background: "#008CBA",
                color: "white",
                border: "none",
                cursor: "pointer",
                borderRadius: "10px",
              }}
            >
              Complete Lap
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LapLineTracker;