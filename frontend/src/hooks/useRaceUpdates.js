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
    return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error("Error parsing 'currentRace' from localStorage:", error);
      return null;
    }    
  });

  const [nextRace, setNextRace] = useState(() => {
    try {
    const stored = localStorage.getItem("nextRace");
    // if (!stored || stored === "undefined") return null;
    // const parsed = JSON.parse(stored);
    return stored ? JSON.parse(stored) : null; //nextRace is expected to be an object (or null), match currentRace’s pattern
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

  const handleRaceAdded = (newRace) => {
    setRaces(prev => [...prev, newRace]);
    localStorage.setItem("races", JSON.stringify([...races, newRace]));
    console.log("Race added:", newRace);
  };

  const handleRaceUpdated = (updated) => {
    if (!updated || !updated.id) {
      console.warn("raceUpdated received null or invalid object", updated);
      return;
    }
    console.log("Received raceUpdated event:", updated);
    setRaces(prev => prev.map(race => (race.id === updated.id ? updated : race)));
    // Do not clear currentRace here.
    localStorage.setItem("currentRace", JSON.stringify(updated));
  };

  const handleRaceDeleted = ({ id }) => {
    setRaces(prev => prev.filter(race => race.id !== id));
    console.log("Race deleted, id:", id);
  };

  const handleRaceModeUpdate = (data) => {
    console.log("Race mode updated:", data.mode);
    setFlagMode(data.mode);
  };

  const handleCurrentRaceUpdated = (data) => {
    if (data) {
      console.log("Setting active current race:", data.id);
    } else {
      console.log("Clearing current race, no active race.");
    }
    setCurrentRace(data || null);
  };

  const handleRaceCompleted = (data) => {
    if (!data || !data.raceId) {
      console.error("Invalid raceCompleted data:", data);
      return;
    }
    console.log("Race completed:", data);
    setRaces(prevRaces =>
      prevRaces.map(race =>
        race.id === data.raceId ? { ...race, status: "completed" } : race
      )
    );
    setCurrentRace(null);
    // Optionally, update nextRace if needed:
    setNextRace(prev => (prev && prev.id === data.raceId ? null : prev));
  };

  const handleNextRaceActivated = (data) => {
    console.log("Next race activated by:", data.source, data.nextRace);
    // Update both nextRace and currentRace so the new race becomes active.
    setNextRace(data.nextRace);
    setCurrentRace(data.nextRace);
    localStorage.setItem("nextRace", JSON.stringify(data.nextRace));
  };  

  socket.on("initialRaceData", handleInitialRaceData);
  socket.on("raceAdded", handleRaceAdded);
  socket.on("raceUpdated", handleRaceUpdated);
  socket.on("raceDeleted", handleRaceDeleted);
  socket.on("raceModeUpdate", handleRaceModeUpdate);
  socket.on("currentRaceUpdated", handleCurrentRaceUpdated);
  socket.on("raceCompleted", handleRaceCompleted);
  socket.on("nextRaceActivated", handleNextRaceActivated);

  return () => { // Cleanup listeners once on unmount
    socket.off("initialRaceData", handleInitialRaceData);
    socket.off("raceAdded", handleRaceAdded);
    socket.off("raceUpdated", handleRaceUpdated);
    socket.off("raceDeleted", handleRaceDeleted);
    socket.off("raceModeUpdate", handleRaceModeUpdate);
    socket.off("currentRaceUpdated", handleCurrentRaceUpdated);
    socket.off("raceCompleted", handleRaceCompleted);
    socket.off("nextRaceActivated", handleNextRaceActivated);
  };
}, []);

  // socket.on("initialRaceData",  handleInitialRaceData);
  //   console.log("Updated currentRace:", currentRace);

  //    socket.on('raceAdded', (newRace) => {  // listen for raceAdded events
  //     setRaces((prev) => [...prev, newRace]); // add the new
  //     localStorage.setItem("races", JSON.stringify(newRace));
  //     console.log("Race added:", newRace);
  //   });
    
  //   socket.on("raceStarted", ({status}) => { //updatedRace
  //     console.log("Race started update received");
  //     setCurrentRace((prev) => {
  //       if (!prev) {
  //         console.warn("No current race to update.");
  //         return prev;
  //       }
  //       return { ...prev, status };
  //     });
  //   });   
 
  //   socket.on('raceUpdated', (updated) => { 
  //     if (!updated || !updated.id) {
  //       console.warn("raceUpdated received null or invalid object", updated);
  //       return;
  //     }
  //     console.log("Received raceUpdated event:", updated);
  //     setRaces(prev => 
  //       prev.map((race) => (race.id === updated.id ? updated : race))
  //     );
  //     console.log("Race updated:", updated);
  //   });

  //   socket.on('raceDeleted', ({ id  }) => {  // listen for raceDeleted events
  //     setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
  //     console.log("Race deleted, id:", id);
  //   });    
  
  //   // update flag mode // subscribe on race mode updating
  //   socket.on('raceModeUpdate', (data) => {
  //     //console.log("Race mode updated:", data.mode);
  //     setFlagMode(data.mode); // update flag mode
  //   });
         
  //    socket.on('currentRaceUpdated', (updatedRace) => {
  //     setCurrentRace(updatedRace); //|| null);
  //     // setRaces((prevRaces) =>
  //     //   prevRaces.map((race) =>
  //     //     race.id === updatedRace.id ? { ...race, status: updatedRace.status } : race
  //     //   )
  //     // );
  //     // console.log("currentRaceUpdated:", updatedRace);
  //     localStorage.setItem("currentRace", JSON.stringify(updatedRace));
  //     //setCurrentRace(null); // <-- This resets the currentRace immediately.
  //   }); 
    
  //   socket.on("raceCompleted", (data) => {
  //     if (!data || !data.raceId) {
  //       console.error("Invalid raceCompleted data:", data);
  //       return;
  //     }
  //     console.log("Race completed:", data);
  //     setRaces((prevRaces) => {
  //       if (!Array.isArray(prevRaces)) {
  //         console.error("Races is not an array:", prevRaces);
  //         return prevRaces;
  //       }
  //       return prevRaces.map((race) =>
  //         race.id === data.raceId ? { ...race, status: "completed" } : race
  //       );
  //     });
  //     setCurrentRace(null); // Clear the current race
  //     setNextRace((prev) => (prev && prev.id === data.raceId ? null : prev)); // Update next race if needed
  //   });  
  
    // const handleNextRaceActivated = (data) => {
    //   console.log("Next race activated by:", data.source, data.nextRace);
    //   if (data.nextRace && currentRace && data.nextRace.id === currentRace.id) {
    //     console.warn("Next race is the same as current race:", data.nextRace);
    //     return;
    //   }
    //   setNextRace(data.nextRace || data);
    //   setCurrentRace(data.nextRace);
    //   localStorage.setItem("nextRace", JSON.stringify(data.nextRace));
    //   console.log("Next race activated by:", data.source);
    // };
    
    // socket.on('nextRaceActivated', handleNextRaceActivated);

    // socket.on("leaderboardUpdated", (data) => {
    //   console.log("Leaderboard:", data);
    // });
    
    // socket.on("timer-update", (data) => {
    //   if (typeof data.time !== "number" || typeof data.isRunning !== "boolean") {
    //     console.error("Invalid timer-update data:", data);
    //     return;
    //   }
    //   console.log("Race timer update received:", data);
    //   setIsRaceRunning(data.isRunning);
    //   if (!data.isRunning) {
    //     setCurrentRace((prev) => (prev ? { ...prev, status: "stopped", status: "stopped", endTime: new Date().toISOString() } : prev));
    //   }
    // }); 

  //   return () => { // cleanup on unmount
  //     socket.off('initialRaceData', handleInitialRaceData);
  //     socket.off('raceAdded');
  //     socket.off('raceUpdated');
  //     socket.off('raceDeleted');
  //     socket.off('raceModeUpdate');
  //     socket.off('currentRaceUpdated');
  //     socket.off("leaderboardUpdated");
  //     socket.off("raceStarted"); 
  //     socket.off("raceCompleted"); 
  //     socket.off('nextRaceActivated', handleNextRaceActivated);
  //     //socket.off("timer-update");
  //     //socket.disconnect();
  //   };
  // }, []);
  
//console.log("Current races value:", races);
return { races, flagMode, currentRace, nextRace };
};
export default useRaceUpdates;