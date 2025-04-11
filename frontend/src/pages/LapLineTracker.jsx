// LapLineTracker.jsx
import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';

console.log("LapLineTracker loaded");

const LapLineTracker = () => { //isLapRunning
    const { currentRace, races } = useRaceUpdates();
    const [laps, setLaps] = useState({}); //stored laps per car
    //const [isLapRunning, setIsLapRunning] = useState(false);
    const {raceTime, isRunning, lapTime, setIsLapRunning, isLapRunning} = useTimer();
    //const { isLapRunning } = useTimer();//currentRace

    // Try to auto-set started race from status "started" or "active"
     useEffect(() => {
      console.log("Current race:", currentRace);
       if (currentRace && currentRace.status === "active") {
      console.log("Race is active:", currentRace);
       } else {
      console.warn("No active race found.");
     }
    }, [currentRace]);
 
     //  log changes in  currentRace и isLapRunning
    useEffect(() => {
      console.log("LapLineTracker currentRace updated:", currentRace);
      console.log("LapLineTracker isLapRunning updated:", isLapRunning);
    }, [currentRace, isLapRunning]);


  useEffect(() => {         
    const handleTimerUpdate = (data) => {
      console.log("Timer update received:", data);
      if (data.type === "race") {
        setIsLapRunning(data.isRunning); // Устанавливаем состояние таймера
      }
    };
    
    const handleCurrentRaceUpdated = (updatedRace) => {
      console.log("Current race updated:", updatedRace);
      if (updatedRace && updatedRace.status === "active") {
        setIsLapRunning(true); // Включаем таймер, если гонка активна
      }
    };

    const handleRaceFinished = () => {
      console.log("Race finished, disabling lap buttons.");
      setIsLapRunning(false);
      setLaps({});
   };
    const handleLeaderboardUpdated = (data) => {
      console.log("Leaderboard Updated:", data);
      /* if (Array.isArray(data?.entries)) { */
        const lapData = {};
        data.entries.forEach((entry) => {
          lapData[entry.car] = entry.currentLap;
        });
        setLaps(lapData);
      /*} else {
        console.error("Expected leaderboard 'entries' array, received:", data); */
        //}
    };
    // socket.on("initialRaceData", handleInitialRaceData);
    socket.on("timer-update", handleTimerUpdate);
    socket.on("currentRaceUpdated", handleCurrentRaceUpdated);
    socket.emit("get-timer-status");
    socket.on("raceFinished", handleRaceFinished);
    socket.on("leaderboardUpdated", handleLeaderboardUpdated);
    
    return () => {
      socket.off("currentRaceUpdated", handleCurrentRaceUpdated);
      socket.off("raceFinished", handleRaceFinished);
      socket.off("leaderboardUpdated", handleLeaderboardUpdated);
      socket.off("timer-update", handleTimerUpdate);
      };
    }, [isLapRunning, currentRace]);

  console.log("Race Time:", raceTime);
  console.log("Is Running:", isRunning); 
    
  const handleLapCompleted = (carNumber, driver) => { //lap completed event
      if (!currentRace || !isLapRunning) {
        console.warn("Cannot complete lap: Race is not active or lap is not running.");
        return;
     }
     // block button for 500 ms to sent event
      setIsLapRunning(false);

        socket.emit('lapCompleted', {
            raceId: currentRace.id,
            car: carNumber,
            driver: driver ||"",
            lapTime: Date.now(), //timestamp
        });

        setLaps((prev) => ({
            ...prev,
            [carNumber]: (prev[carNumber] || 0) + 1,
        }));
      console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
    // unblock button after 500 ms
    setTimeout(() => setIsLapRunning(true), 500);
    };
    
    const showLapButtons =
    currentRace &&
    ((currentRace.status === "active")) && //|| (currentRace.status === "pending")
    isLapRunning /* && isRunning */;
    // &&currentRace.id !== nextRace?.id; 

    console.log("showLapButtons:", showLapButtons);
    console.log("currentRace:", currentRace);
    console.log("isLapRunning:", isLapRunning); // except nextRace

 // UI before race starts
  if (!currentRace || currentRace.status !== "active") {
  console.log("No active race or race is completed.");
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
   }
    // UI after race has started
    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Lap Line Tracker</h2>
            <h3>Current Race: {currentRace.sessionName}</h3>
          
            <div style={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {/* Array.isArray(currentRace?.cars) &&*/ currentRace.cars.map((car) => (
                    <button
                        key={car.number}
                        onClick={() => /* car?.number &&  */handleLapCompleted(car.number, car.driver)}
                        disabled={!isLapRunning} //disable button if no race
                        style={{
                            fontSize: '20px',
                            padding: '20px',
                            background: '#008CBA',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            borderRadius: '10px',
                            opacity: isLapRunning ? 1 : 0.5, //dim button if no race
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

  /* return (
    <div>
      <h2>Lap Line Tracker</h2>
      <button onClick={() => socket.emit('lap-completed')} disabled={!isLapRunning}>Record Lap</button>
    </div>
  );
}; */
  export default LapLineTracker;
  