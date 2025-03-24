// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';

const useRaceUpdates = () => { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null);
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);
  
  useEffect(() => { 
    console.log("Initial races value:", races);
   
    if (!socket.connected) {
      socket.connect();
    } 
    console.log("Requesting races from server...");
    socket.emit("requestRaces");
    socket.emit("requestRaceData");

    const handleRaceData = (data) => {
      console.log("📡 Received race data:", data);
      if (data?.races) setRaces(data.races);
    };
    
    const handleInitialRaceData = (data) => {
      console.log("Handling race data in hook:", data);
    
      if (data?.races) {
        setRaces(data.races);
        localStorage.setItem("races", JSON.stringify(data.races));
      }
    
      if (data?.currentRace?.status === "started") {
        setCurrentRace(data.currentRace);
        //localStorage.setItem("currentRace", JSON.stringify(data.currentRace));
      } else {
        setCurrentRace(null);
        //localStorage.removeItem("currentRace");
      }
    
      if (data?.nextRace) {
        setNextRace(data.nextRace);
        localStorage.setItem("nextRace", JSON.stringify(data.nextRace));
      }
    };

    const handleNextRaceActivated = (race) => {
      setNextRace(race);
      localStorage.setItem("nextRace", JSON.stringify(nextRace));
    };

    socket.on("raceData", handleRaceData);
    socket.on("initialRaceData", handleInitialRaceData);
    socket.on('nextRaceActivated', handleNextRaceActivated);

    socket.on('raceAdded', (race) => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]);
    });
 
    socket.on('raceUpdated', (updated) => { 
      if (!updated?.id) {
        console.warn("raceUpdated received null or invalid object", updated);
        return;
      }
      setRaces(prev => prev.map(r => (r.id === updated.id ? updated : r)));
    });

    socket.on('raceDeleted', ({ id  }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
      console.log("Race deleted, id:", id);
    }); 
 
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);  
    });
         
    socket.on('currentRaceUpdated', (race) => {
      console.log("Race status updated:", race);
      setCurrentRace(race);
    });

    socket.on("raceStarted", ({status}) => {
      console.log("Race started update received");
      setCurrentRace(prev => prev ? { ...prev, status } : prev);
    });

    return () => { // cleanup on unmount
      socket.off("raceData", handleRaceData);
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('nextRaceActivated', handleNextRaceActivated);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off("raceStarted");      
    };
  }, []);
  
  console.log("Current races value:", races);
  return { races, flagMode, currentRace, nextRace, setCurrentRace };
}
export default useRaceUpdates;