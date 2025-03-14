// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from "../config/socket.js"; 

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

  const handleRaceModeUpdate = (data) => {
    console.log("WebSocket received raceModeUpdate event:", data);

    if (!data || !data.mode) {
      console.error("Invalid flag mode received:", data);
      return;
    }

    setFlagMode((prevMode) => {
      console.log(`Updating flag mode from ${prevMode} to ${data.mode}`);
      return data.mode;
    });

    if (data.mode === "Finish") {
      console.log("Race is finished! Updating UI...");
    }
  };
  
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    socket.on("initialRaceData", (data) => {
      console.log("Received initial race data:", data);
  
      setRaces(data.races || []);
      setFlagMode(data.flagMode || null);
      setCurrentRace(data.currentRace || null);
      setNextRace(data.nextRace || null);
    });      

    socket.on("raceAdded", (race) => {
      console.log("New race added:", race);
      setRaces((prev) => [...prev, race]);
    });

    socket.on('raceUpdated', (updatedRace) => {
      console.log("Received raceUpdated event:", updatedRace);
    
      setRaces((prevRaces) => {
        const updatedList = prevRaces.map((race) =>
          race.id === updatedRace.id ? updatedRace : race
        );
        console.log("Updated Races List:", updatedList);
        return updatedList;
      });
    });            
    
    socket.on("raceModeUpdate", (data) => {
      console.log("Received raceModeUpdate event:", data);
      if (!data || !data.mode) {
          console.error("Invalid flag mode received:", data);
          return;
      }
  
      setFlagMode((prevMode) => {
          console.log(`Updating flag mode from ${prevMode} to ${data.mode}`);
          return data.mode;
      });
  
      if (data.mode === "Finish") {
          console.log("Race is finished! Updating UI...");
      }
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
      socket.off('raceUpdated');
      socket.off('raceModeUpdate', handleRaceModeUpdate);
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
      socket.disconnect();
    };
  }, []);

  const addRace = (newRace) => {
    console.log("Sending addRace event:", newRace);
    socket.emit('addRace', newRace);
  };

  const deleteRace = (id) => {
    console.log("Sending deleteRace event:", id);
    socket.emit("deleteRace", { id });
  };
  
  const editRace = (id, updatedData) => {
    console.log("Sending editRace event:", { id, updatedData });
    socket.emit("editRace", { id, updatedData });
  };

  let lastMode = null;  // Track the last sent mode

  const updateRaceMode = (mode) => {
    if (lastMode === mode) {
        console.warn(`Skipping redundant mode update: ${mode}`);
        return;
    }

    if (process.env.NODE_ENV === "development") {
      console.log("Emitting raceModeUpdate event:", mode);
    }  
  
    socket.emit("raceModeUpdate", { mode });
    lastMode = mode;
  };

  return { races, flagMode, setFlagMode, currentRace, nextRace, addRace, deleteRace, editRace, updateRaceMode };
}

export default useRaceUpdates;