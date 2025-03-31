// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';

function useRaceUpdates() { 
  const [races, setRaces] = useState(() => {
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
  
  const [flagMode, setFlagMode] = useState(null);
  
  const [currentRace, setCurrentRace] = useState(() => { 
    try { 
      const stored = localStorage.getItem("currentRace");
      if (!stored) return null;
      const parsed = JSON.parse(stored);
      return parsed;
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
      return parsed;
    } catch (error) {
      console.error("Error parsing 'nextRace' from localStorage:", error);
      return null;
    }  
  });
  
  useEffect(() => {
    // Define event handlers first to avoid reference issues
    const handleRaceData = (data) => {
      if (data?.races) setRaces(data.races);
    };
    
    const handleInitialRaceData = (data) => {
      console.log("Received initial race data:", data);
      setRaces(data.races || []);
      setFlagMode(data.flagMode || null);
      setCurrentRace(data.currentRace || null);
      setNextRace(data.nextRace || null);
    };
    
    const handleNextRaceActivated = (race) => {
      console.log("Next race activated:", race);
      setNextRace(race);
      localStorage.setItem("nextRace", JSON.stringify(race));
    };
    
    // Request initial data
    socket.emit("requestRaces");
    console.log("Updated currentRace:", currentRace);

    // Register event handlers
    socket.on("initialRaceData", handleInitialRaceData);
    socket.on("raceData", handleRaceData);
    socket.on("nextRaceActivated", handleNextRaceActivated);

    socket.on("raceStarted", (data) => {
      console.log("Race started update received");
      setCurrentRace((prev) => {
        if (!prev) {
          console.warn("No current race to update.");
          return prev;
        }
        return { ...prev, status: data.status || "started" };
      });
    });

    socket.on('raceAdded', (newRace) => {
      console.log('Race added:', newRace);
      setRaces((prev) => [...prev, newRace]);
      localStorage.setItem("races", JSON.stringify([...races, newRace]));
    });
 
    socket.on('raceUpdated', (updated) => { 
      if (!updated || !updated.id) {
        console.warn("raceUpdated received null or invalid object", updated);
        return;
      }
      
      console.log("Race updated:", updated);
      
      // Update races list
      setRaces(prev => 
        prev.map(race => race.id === updated.id ? updated : race)
      );
      
      // If this is the current race, update it
      if (currentRace && currentRace.id === updated.id) {
        setCurrentRace(updated);
        localStorage.setItem("currentRace", JSON.stringify(updated));
      }
      
      // If this is the next race, update it
      if (nextRace && nextRace.id === updated.id) {
        setNextRace(updated);
        localStorage.setItem("nextRace", JSON.stringify(updated));
      }
    });

    socket.on('raceDeleted', ({ id }) => {
      console.log("Race deleted, id:", id);
      setRaces(prev => prev.filter(race => race.id !== id));
      
      // If deleted race was current or next, clear it
      if (currentRace && currentRace.id === id) {
        setCurrentRace(null);
        localStorage.removeItem("currentRace");
      }
      
      if (nextRace && nextRace.id === id) {
        setNextRace(null);
        localStorage.removeItem("nextRace");
      }
    }); 

    socket.on('racesUpdated', (updatedRaces) => {
      setRaces(updatedRaces);
      localStorage.setItem("races", JSON.stringify(updatedRaces));
    });
 
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    });
         
    socket.on('currentRaceUpdated', (updatedRace) => {
      setCurrentRace(updatedRace || null);
      
      if (updatedRace) {
        setRaces((prevRaces) =>
          prevRaces.map((race) =>
            race.id === updatedRace.id ? { ...race, status: updatedRace.status } : race
          )
        );
        
        console.log("currentRaceUpdated:", updatedRace);
        localStorage.setItem("currentRace", JSON.stringify(updatedRace));
      }
    });

    socket.on("timer-update", (data) => {
      console.log("Race timer update received:", data);
      if (!data.isRunning) {
        setCurrentRace((prev) => (prev ? { ...prev, status: "stopped" } : prev));
      }
    }); 

    return () => {
      socket.off("raceData", handleRaceData);
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('nextRaceActivated', handleNextRaceActivated);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('racesUpdated');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off("raceStarted"); 
      socket.off("raceCompleted"); 
      socket.off("timer-update");
    };
  }, [currentRace, nextRace, races]); 
  
  console.log("Current races value:", races);
  return { races, flagMode, currentRace, nextRace, setCurrentRace };
}

export default useRaceUpdates;