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
    
    socket.on("raceModeUpdate", ({ mode }) => {
      if (!mode) {
        console.error("Received undefined flag mode");
        return;
      }
    
      console.log("Updating Flag Mode:", mode);
      setFlagMode((prevMode) => {
        if (prevMode !== mode) {
          console.log("Flag Mode Updated in State:", mode);
          return mode;
        }
        return prevMode;
      });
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
      socket.off('raceModeUpdate');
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

  const updateFlagMode = (mode) => {
    console.log("Sending updateFlagMode event:", mode);
    socket.emit("updateFlagMode", mode);
  };

  return { races, flagMode, currentRace, nextRace, addRace, deleteRace, editRace, updateFlagMode };
}

export default useRaceUpdates;