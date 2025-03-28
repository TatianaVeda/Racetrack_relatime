// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';
//const socket = io(process.env.REACT_APP_WS_URL);

// if safe only server storage as a true 
//const [races, setRaces] = useState([]);
// and socket.on("initialRaceData", data => setRaces(data.races))

function useRaceUpdates() { 
  const [races, setRaces] = useState(()=> {
    try {
    const stored = localStorage.getItem("races");
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Error parsing 'races' from localStorage:", error);
    return [];
  }   
  });
  const [flagMode, setFlagMode] = useState (null); // useState([]);
  const [currentRace, setCurrentRace] = useState(() => { 
    try { 
    const stored = localStorage.getItem("currentRace");
    if (!stored) return null;
    const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Error parsing 'currentRace' from localStorage:", error);
      return null;
    }    
  });

  const [nextRace, setNextRace] = useState(() => {
    try {
    const stored = localStorage.getItem("nextRace");
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Error parsing 'nextRace' from localStorage:", error);
    return null;
  }  
  });
  
useEffect(() => { 
    console.log("Initial races value:", races);
   
    if (!socket.connected) {
      socket.connect();
    } 
    console.log("Requesting races from server...");
    socket.emit("requestRaces");
    
  const handleInitialRaceData = (data) => {
    console.log("Received initial race data:", data);
    setRaces(data.races || []);
    setFlagMode(data.flagMode || null);
    setCurrentRace(data.currentRace || null);
    setNextRace(data.nextRace || null);
    };
    socket.on("initialRaceData",  handleInitialRaceData);
    console.log("Updated currentRace:", currentRace);

    socket.on("raceStarted", ({status}) => { //updatedRace
      console.log("Race started update received");
      setCurrentRace((prev) => {
        if (!prev) {
          console.warn("No current race to update.");
          return prev;
        }
        return { ...prev, status };
      });
    });

    socket.on('raceAdded', (newRace) => {  // listen for raceAdded events
      setRaces((prev) => [...prev, newRace]); // add the new
      localStorage.setItem("races", JSON.stringify(newRace));
      console.log("Race added:", newRace);
    });
 
    socket.on('raceUpdated', (updated) => { 
      if (!updated || !updated.id) {
        console.warn("raceUpdated received null or invalid object", updated);
        return;
      }
      console.log("Received raceUpdated event:", updated);
      setRaces(prev => 
        prev.map((race) => (race.id === updated.id ? updated : race))
      );
      console.log("Race updated:", updated);
    });

    socket.on('raceDeleted', ({ id  }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
      console.log("Race deleted, id:", id);
    });    
  
    // update flag mode // subscribe on race mode updating
    socket.on('raceModeUpdate', (data) => {
      //console.log("Race mode updated:", data.mode);
      setFlagMode(data.mode); // update flag mode
    });
         
    socket.on('currentRaceUpdated', (updatedRace) => {
      setCurrentRace(updatedRace || null);
      setRaces((prevRaces) =>
        prevRaces.map((race) =>
          race.id === updatedRace.id ? { ...race, status: updatedRace.status } : race
        )
      );
      console.log("currentRaceUpdated:", updatedRace);
      localStorage.setItem("currentRace", JSON.stringify(updatedRace));
    });
    
    socket.on("raceCompleted", (data) => {
      console.log("Race completed:", data);
      setRaces((prevRaces) =>
        prevRaces.map((race) =>
          race.id === data.raceId ? { ...race, status: 'completed' } : race
        )
      );
    });   
  
    const handleNextRaceActivated = (race) => {
      setNextRace(race);
      localStorage.setItem("nextRace", JSON.stringify(race));
    };
    socket.on('nextRaceActivated', handleNextRaceActivated);

  /*   socket.on("race-timer-update", (data) => {
      console.log("Race timer update received:", data);
      if (!data.running) {
        setCurrentRace((prev) => (prev ? { ...prev, status: "stopped" } : prev));
      }
    }); */

    return () => { // cleanup on unmount
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off("raceStarted"); 
      socket.off("raceCompleted"); 
      socket.off('nextRaceActivated', handleNextRaceActivated);
      //socket.off("race-timer-update");
      //socket.disconnect();
    };
  }, []);
  
console.log("Current races value:", races);
return { races, flagMode, currentRace, nextRace };
};
export default useRaceUpdates;  

  /* 
    const addRace = (newRace) => {
    console.log("Sending addRace event:", newRace);
    socket.emit('addRace', newRace);
  }; 

  const deleteRace = (id) => {
    console.log("Sending deleteRace event:", id);
   // socket.emit("deleteRace", { id });
  };
  
  const editRace = (id, updatedData) => {
    console.log("Sending editRace event:", { id, updatedData });
   // socket.emit("editRace", { id, updatedData });
  };  

  const updateFlagMode = (mode) => {
    console.log("Sending updateFlagMode event:", mode);
   // socket.emit("updateFlagMode", mode);
  };
   */
 
  /*useEffect(() => { 
    const createRace = () => {
    socket.emit("createRace");
  };
  const addRace = (id) => {
    socket.emit("addCarToRace", { id });
  };
   const editCar = (id, index, newNumber, newDriver) => {
    socket.emit("editCar", { id, index, newNumber, newDriver });
  }; 
  const deleteRace = (id) => {
    socket.emit("deleteRace", { id });
  };
});
  return { 
    races,
    flagMode,
    currentRace,
    nextRace,
    createRace,
    addCarToRace,
    editCar,
    deleteRace,
   };  
 }  []); */
