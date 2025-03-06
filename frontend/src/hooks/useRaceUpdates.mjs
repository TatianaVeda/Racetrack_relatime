// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from "../config/socket.mjs"; 

function useRaceUpdates() { 
  const [races, setRaces] = useState(() => {
    const storedRaces = localStorage.getItem("races");
    return storedRaces ? JSON.parse(storedRaces) : [];
  });

  const [flagMode, setFlagMode] = useState(() => localStorage.getItem("flagMode") || null);
  const [currentRace, setCurrentRace] = useState(() => {
    const storedCurrentRace = localStorage.getItem("currentRace");
    return storedCurrentRace ? JSON.parse(storedCurrentRace) : null;
  });
  const [nextRace, setNextRace] = useState(() => {
    const storedNextRace = localStorage.getItem("nextRace");
    return storedNextRace ? JSON.parse(storedNextRace) : null;
  });
  
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    socket.on("initialRaceData", (initialData) => {
      setRaces(initialData);
      setFlagMode(data.flagMode);
      setCurrentRace(data.currentRace);
      setNextRace(data.nextRace);
    });

    socket.on("raceAdded", (race) => {
      setRaces((prev) => [...prev, race]);
    });

    socket.on("raceUpdated", (updatedRace) => {
      setRaces((prev) =>
        prev.map((race) => (race.id === updatedRace.id ? updatedRace : race))
      );
    });

    socket.on("raceDeleted", ({ id }) => {
      setRaces((prev) => prev.filter((race) => race.id !== id));
    });

    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
      localStorage.setItem("nextRace", JSON.stringify(race));
    });

    return () => {
      socket.off("initialRaceData");
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
      socket.disconnect();
    };
  }, []);

  const addRace = (newRace) => {
    socket.emit('addRace', newRace); // Emit event to the server
  };

  const deleteRace = (id) => {
    socket.emit("deleteRace", { id });
  };

  const updateFlagMode = (mode) => {
    socket.emit("updateFlagMode", mode);
  };

  return { races, flagMode, currentRace, nextRace, addRace, deleteRace, updateFlagMode };
}

export default useRaceUpdates;