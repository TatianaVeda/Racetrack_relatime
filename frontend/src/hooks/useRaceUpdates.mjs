// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from "../config/socket.mjs"; 

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null);
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);
  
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

    socket.on("raceUpdated", (updatedRace) => {
      if (!updatedRace || !updatedRace.id) {
        console.error("Received invalid race update:", updatedRace);
        return;
      }
    
      console.log("Updating race:", updatedRace);
      setRaces((prev) =>
        prev.map((race) => (race.id === updatedRace.id ? updatedRace : race))
      );
    });                  

    socket.on("raceModeUpdate", ({ mode }) => {
      if (!mode) {
        console.error("Received undefined flag mode");
        return;
      }
    
      console.log("Updating Flag Mode:", mode);
      setFlagMode((prevMode) => (prevMode === mode ? prevMode : mode));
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