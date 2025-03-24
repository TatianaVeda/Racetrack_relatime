import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import useTimer from '../hooks/useTimer.js';

console.log("🏁 LapLineTracker loaded");

const LapLineTracker = () => {
  const { races, currentRace, setCurrentRace } = useRaceUpdates();
  const [laps, setLaps] = useState({});
  const [showButtons, setShowButtons] = useState(false);

  // Try to auto-set started race from list
  useEffect(() => {
    if (!currentRace && races.length > 0) {
      const started = races.find(r => r.status === "started");
      if (started) {
        console.log("📦 initialRaceData with started race:", started);
        setCurrentRace(started);
        socket.emit("currentRaceUpdated", started);
      }
    }
  }, [races, currentRace]);

  // Socket event listeners
  useEffect(() => {
    socket.on("initialRaceData", (data) => {
      if (data?.currentRace?.status === "started") {
        console.log("📦 initialRaceData with started race:", data.currentRace);
        setCurrentRace(data.currentRace);
      }
    });

    socket.on("lapTimerStarted", () => {
      console.log("✅ Lap Timer Started");
      setShowButtons(true);
    });

    socket.on("lapTimerStopped", () => {
      console.log("⏹️ Lap Timer Stopped");
      setShowButtons(false);
    });

    socket.on("raceFinished", () => {
      console.log("🏁 Race finished");
      setShowButtons(false);
    });

    socket.on("leaderboardUpdated", (data) => {
      if (Array.isArray(data?.entries)) {
        const lapData = {};
        data.entries.forEach(entry => {
          lapData[entry.car] = entry.currentLap;
        });
        setLaps(lapData);
      }
    });

    return () => {
      socket.off("initialRaceData");
      socket.off("lapTimerStarted");
      socket.off("lapTimerStopped");
      socket.off("raceFinished");
      socket.off("leaderboardUpdated");
    };
  }, []);

  const handleLapCompleted = (carNumber, driver) => {
    console.log(`Lap completed: Car ${carNumber} - Driver ${driver}`);
    socket.emit("lapCompleted", {
      raceId: currentRace.id,
      car: carNumber,
      driver,
      lapTime: Date.now()
    });
    setLaps(prev => ({
      ...prev,
      [carNumber]: (prev[carNumber] || 0) + 1
    }));
  };

  // UI before race starts
  if (!currentRace || !showButtons) {
    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        <h2>Lap Line Tracker</h2>
        <h3>Current Race: {currentRace?.sessionName || "No active race"}</h3>
        <p style={{ fontSize: "18px", fontWeight: "bold", color: "gray" }}>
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
        {currentRace.cars.map((car) => (
          <button
            key={car.number}
            onClick={() => handleLapCompleted(car.number, car.driver)}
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
            {`Car #${car.number} - ${car.driver}`}<br />
            {`Laps: ${laps[car.number] || 0}`}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LapLineTracker;