// LapLineTracker.jsx
import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';

console.log("LapLineTracker loaded");

const LapLineTracker = () => {
    const { currentRace } = useRaceUpdates();
    const [laps, setLaps] = useState({}); //stored laps per car
    const [isLapRunning, setIsLapRunning] = useState(false);
    const { isRunning } = useTimer(currentRace);

    // Socket event listeners
    useEffect(() => {
        // Timer updates affect whether lap buttons are active   
        socket.on("timer-update", ({ type, isRunning }) => {
            if (type === "race") {
                // Only enable lap buttons when race timer is running
                setIsLapRunning(isRunning);
                console.log("Lap buttons enabled:", isRunning);
            }
        });

        const handleRaceFinished = () => {
            console.log("Race finished, disabling lap buttons.");
            setIsLapRunning(false);
            setLaps({});
        };
        
        socket.on("currentRaceUpdated", (race) => {
            console.log("Race update received:", race);
            if (race?.status === 'completed') {
                setIsLapRunning(false);
                setLaps({});
            } else if (race?.status === 'active' && isRunning) {
                setIsLapRunning(true);
            } else {
                setIsLapRunning(false);
            }
        }); 

        socket.on("raceFinished", handleRaceFinished);
        
        // Cleanup
        return () => {
            socket.off("timer-update");
            socket.off("currentRaceUpdated");
            socket.off("raceFinished", handleRaceFinished);
        };
    }, [isRunning]);
    
    // Use strict conditions for showing lap buttons
    const showLapButtons = 
        currentRace && 
        currentRace.status === "active" && 
        isRunning &&
        isLapRunning;

    console.log("showLapButtons:", showLapButtons);
    console.log("currentRace:", currentRace);
    console.log("isLapRunning:", isLapRunning);

    const handleLapCompleted = (carNumber, driver) => {
        if (!currentRace || !isLapRunning) {
            console.warn("Cannot complete lap: Race is not active or lap is not running.");
            return;
        }
        
        // Temporarily disable the button to prevent double clicks
        const buttonElement = document.querySelector(`button[data-car="${carNumber}"]`);
        if (buttonElement) buttonElement.disabled = true;

        socket.emit('lapCompleted', {
            raceId: currentRace.id,
            car: carNumber,
            driver: driver || "",
            lapTime: Date.now()
        });

        setLaps((prev) => ({
            ...prev,
            [carNumber]: (prev[carNumber] || 0) + 1,
        }));
        console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
        
        // Re-enable the button after a short delay
        setTimeout(() => {
            if (buttonElement) buttonElement.disabled = false;
        }, 500);
    };

    // UI before race starts or if race is not active
    if (!showLapButtons) {
        console.log("Race not running or timer inactive — hiding buttons");
        return (
            <div style={{ padding: "20px", textAlign: "center" }}>
                <h2>Lap Line Tracker</h2>
                <h3>Current Race: {currentRace?.sessionName || "No race selected"}</h3>
                <p style={{ fontSize: "18px", fontWeight: "bold", color: "red" }}>
                    Waiting for race to start...
                </p>
                {currentRace && (
                    <p>
                        Race Status: {currentRace.status || "unknown"}<br/>
                        Timer Running: {isRunning ? "Yes" : "No"}<br/>
                        Lap Tracking: {isLapRunning ? "Enabled" : "Disabled"}
                    </p>
                )}
            </div>
        );
    }
  
    // UI after race has started and is active
    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Lap Line Tracker</h2>
            <h3>Current Race: {currentRace.sessionName}</h3>
          
            <div style={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {Array.isArray(currentRace?.cars) && currentRace.cars.map((car) => (
                    <button
                        key={car.number}
                        data-car={car.number}
                        onClick={() => car?.number && handleLapCompleted(car.number, car.driver)}
                        disabled={!isLapRunning}
                        style={{
                            fontSize: '20px',
                            padding: '20px',
                            background: '#008CBA',
                            color: 'white',
                            border: 'none',
                            cursor: isLapRunning ? 'pointer' : 'not-allowed',
                            borderRadius: '10px',
                            opacity: isLapRunning ? 1 : 0.5,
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
  