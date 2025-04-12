import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';
const LapLineTracker = () => { //isLapRunning
  const { currentRace, races } = useRaceUpdates();
    const [laps, setLaps] = useState({}); //stored laps per car 
    const [isLapRunning, setIsLapRunning] = useState(false);
    useEffect(() => {
        socket.on('leaderboardUpdate', (data) => {
            console.log('Leaderboard Updated:', data);
            const lapData = {};
            data.forEach((entry) => {
                lapData[entry.car] = entry.currentLap;
            });
            setLaps(lapData);
        });
        socket.on("lapTimerStarted", () => {
          console.log("Lap Timer Started");
          setIsLapRunning(true);
       });
      socket.on("lapTimerStopped", () => {
          console.log("Lap Timer Stopped");
          setIsLapRunning(false);
       });
       socket.on("raceFinished", () => {
        console.log("Race finished, disabling lap buttons.");
        setIsLapRunning(false);
      });
        return () => {
            socket.off('leaderboardUpdate');
            socket.off("lapTimerStarted");
            socket.off("lapTimerStopped");
            socket.off("raceFinished");
        };
    }, []);
    useEffect(() => {
      if (!currentRace && races.length > 0) {
          console.log("No currentRace found, setting the first race as active.");
          socket.emit('currentRaceUpdated', races[0]);
      }
    }, [races, currentRace]);
    const handleLapCompleted = (carNumber, driver) => {
        if (currentRace?.status !== 'active') {
            console.log('Cannot record lap: Race is not active');
            return;
        }
        console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
        socket.emit('lapCompleted', {
            raceId: currentRace.id,
            car: carNumber,
            driver,
            lapTime: Date.now()
        });
        setLaps((prev) => ({
            ...prev,
            [carNumber]: (prev[carNumber] || 0) + 1,
        }));
    };
    if (!currentRace) {
        return <p>No active race</p>;
    }
    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Lap Line Tracker</h2>
            <h3>Current Race: {currentRace.sessionName}</h3>
            <div style={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {currentRace.cars.map((car) => (
                    <button
                        key={car.number}
                        onClick={() => handleLapCompleted(car.number, car.driver)}
                        disabled={currentRace.status !== 'active'}
                        style={{
                            fontSize: '20px',
                            padding: '20px',
                            background: currentRace.status === 'active' ? '#008CBA' : '#cccccc',
                            color: 'white',
                            border: 'none',
                            cursor: currentRace.status === 'active' ? 'pointer' : 'not-allowed',
                            borderRadius: '10px',
                            opacity: currentRace.status === 'active' ? 1 : 0.5,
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
