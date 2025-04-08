// frontend/src/hooks/useRaceUpdates.js
import { useEffect, useState } from 'react';
import socket from '../config/socket.js';
import useTimer from './useTimer.js';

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
    if (!stored || stored === "undefined") return null;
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
      if (!data) {
        console.error("Received undefined or null data in handleInitialRaceData");
        return;
      }
      console.log("Received initial race data:", data);
       setRaces(data.races || []);
       setFlagMode(data.flagMode || null);
       setCurrentRace(data.currentRace || null);
       setNextRace(data.nextRace || null);
      
      if (data?.currentRace && data.currentRace.status === "active") {
      console.log("initialRaceData with started/active race received:", data.currentRace);
      setCurrentRace(data.currentRace);
      }
    };
    socket.on("initialRaceData",  handleInitialRaceData);
    console.log("Updated currentRace:", currentRace);

    socket.on('raceAdded', (newRace) => {  // listen for raceAdded events
      setRaces((prev) => [...prev, newRace]); // add the new
      localStorage.setItem("races", JSON.stringify(newRace));
      console.log("Race added:", newRace);
    });
    
    socket.on("raceStarted", ({status}) => { //updatedRace
      console.log("Race started update received");
      setCurrentRace((prev) => {
        if (!currentRace) {
          console.error("No current race to update.");
          return;
        }
        if (!prev) {
          console.warn("No current race to update.");
          return prev;
        }
        return { ...prev, status };
      });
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
      if (updatedRace && updatedRace.status === "active") {
        setCurrentRace(updatedRace); //
        setRaces((prevRaces) =>
          prevRaces.map((race) =>
           // race.id === updatedRace.id ? { ...race, status: updatedRace.status } : race
            race.id === updatedRace.id ? { ...race, ...updatedRace } : race 
          )
         );
        console.log("currentRaceUpdated:", updatedRace);
        localStorage.setItem("currentRace", JSON.stringify(updatedRace));
         } else {
        console.warn("Received invalid or inactive currentRace data:", updatedRace);
         setCurrentRace(null);
         }
    }); 
    
    socket.on("raceCompleted", (data) => {
      if (!data || !data.raceId) {
        console.error("Invalid raceCompleted data:", data);
        return;
      }
      console.log("Race completed:", data);
      setRaces((prevRaces) => {
        if (!Array.isArray(prevRaces)) {
          console.error("Races is not an array:", prevRaces);
          return prevRaces;
        }
        return prevRaces.map((race) =>
          race.id === data.raceId ? { ...race, status: "completed", endTime: data.endTime } : race
        );
      });
      setCurrentRace(null); // Clear the current race
      setNextRace((prev) => (prev && prev.id === data.raceId ? null : prev)); // Update next race if needed
    });  
  
    const handleNextRaceActivated = (data) => {
      if (data.nextRace && currentRace && data.nextRace.id === currentRace.id) {
        console.warn("Next race is the same as current race:", data.nextRace);
        return;
      }
      setNextRace(data.nextRace || data);
      localStorage.setItem("nextRace", JSON.stringify(data.nextRace));
      console.log("Next race activated:", data.source);
    };
    socket.on('nextRaceActivated', handleNextRaceActivated);

    socket.on("leaderboardUpdated", (data) => {
      console.log("Leaderboard:", data);
    });
    /* socket.on("timer-update", (data) => {
      if (typeof data.time !== "number" || typeof data.isRunning !== "boolean") {
        console.error("Invalid timer-update data:", data);
        return;
      }
      console.log("Race timer update received:", data);
      setIsRunning(data.isRunning);
      if (!data.isRunning) {
        setCurrentRace((prev) => (prev ? { ...prev, status: "stopped", endTime: new Date().toISOString() } : prev));
      }
    });  */

    return () => { // cleanup on unmount
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off("leaderboardUpdated");
      socket.off("raceStarted"); 
      socket.off("raceCompleted"); 
      socket.off('nextRaceActivated', handleNextRaceActivated);
      
      //socket.disconnect();
    };
  }, []);
  
console.log("Current races value:", races);
console.log("Current currentRace:", currentRace);
console.log("Next race:", nextRace);
return { races, flagMode, currentRace, nextRace };
};
export default useRaceUpdates;