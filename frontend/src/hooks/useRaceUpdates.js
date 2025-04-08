// frontend/src/hooks/useRaceUpdates.js
import { useEffect, useState } from 'react';
import socket from '../config/socket.js';

function useRaceUpdates() { 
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
    };
    
    // Listen for error events from the server
    socket.on('error', (errorData) => {
      console.error("Socket error:", errorData.message);
    });
    
    // Listen for timer updates
    socket.on('timer-update', (timerData) => {
      console.log("Timer update:", timerData);
    });
    
    socket.on("initialRaceData", handleInitialRaceData);
    console.log("Updated currentRace:", currentRace);

    socket.on('raceAdded', (newRace) => {  // listen for raceAdded events
      setRaces((prev) => [...prev, newRace]); // add the new
      console.log("Race added:", newRace);
    });
    
    socket.on("raceStarted", (data) => {
      console.log("Race started event received:", data);
      
      // Get the race ID from the data or use the current race ID
      const raceId = data.raceId || (data.race?.id) || (currentRace ? currentRace.id : null);
      
      if (!raceId) {
        console.warn("No race ID provided in raceStarted event");
        return;
      }
      
      // If we have the full race data in the event, use it directly
      if (data.race) {
        console.log("Using full race data from raceStarted event");
        const raceData = data.race;
        
        // Update the races array
        setRaces(prevRaces => 
          prevRaces.map(race => 
            race.id === raceId ? { ...race, ...raceData } : race
          )
        );
        
        // Set as current race if needed
        setCurrentRace(prevRace => {
          // If current race exists but is different, keep it
          if (prevRace && prevRace.id !== raceId) {
            return prevRace;
          }
          return raceData;
        });
        
      } else {
        // Just got the basic event, update the race state
        console.log("Updating race status from basic raceStarted event");
        
        // Update the race in the races list
        setRaces(prevRaces => 
          prevRaces.map(race => 
            race.id === raceId 
              ? { 
                  ...race, 
                  status: 'active', 
                  mode: 'Safe', 
                  startTime: new Date().toISOString(),
                  isRunning: true
                } 
              : race
          )
        );
        
        // If the currentRace exists, update its status too
        if (currentRace && currentRace.id === raceId) {
          setCurrentRace(prevRace => ({
            ...prevRace, 
            status: 'active',
            mode: 'Safe',
            startTime: new Date().toISOString(),
            isRunning: true
          }));
        }
      }
      
      // Update flag mode for the UI
      setFlagMode('Safe');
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
      
      // Also update currentRace if it's the same race
      if (currentRace && currentRace.id === updated.id) {
        setCurrentRace(updated);
      }
      
      console.log("Race updated:", updated);
    });

    socket.on('raceDeleted', ({ id }) => {
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
      console.log("Race deleted, id:", id);
    });    
  
    // update flag mode
    socket.on('raceModeUpdate', (data) => {
      console.log("Race mode update received:", data);
      setFlagMode(data.mode); // update flag mode
    });
         
    socket.on('currentRaceUpdated', (updatedRace) => {
      console.log("currentRaceUpdated received:", updatedRace);
      if (updatedRace) {
        console.log("currentRaceUpdated:", updatedRace);
        setCurrentRace(updatedRace);
        
        // Also update the race in the races array
        setRaces((prevRaces) =>
          prevRaces.map((race) =>
            race.id === updatedRace.id ? { ...race, ...updatedRace } : race 
          )
        );
      } else {
        console.log("Received null currentRaceUpdated - clearing current race");
        setCurrentRace(null);
      }
    }); 
    
    socket.on("raceCompleted", (data) => {
      console.log("Race completed event received:", data);
      
      // Handle case where data contains raceId or id
      const raceId = data.raceId || data.id;
      
      if (!raceId) {
        console.error("Invalid raceCompleted data:", data);
        return;
      }
      
      console.log("Race completed:", data);
      setRaces((prevRaces) => {
        return prevRaces.map((race) =>
          race.id === raceId ? { ...race, status: "completed", endTime: data.endTime || new Date().toISOString() } : race
        );
      });
      
      // If the completed race is the current race, update its status
      if (currentRace && currentRace.id === raceId) {
        setCurrentRace((prevRace) => {
          if (!prevRace) return null;
          return { ...prevRace, status: "completed", endTime: data.endTime || new Date().toISOString() };
        });
      }
    });  
  
    socket.on('nextRaceActivated', (data) => {
      if (!data || (!data.nextRace && !data.id)) {
        console.warn("Invalid nextRaceActivated data:", data);
        return;
      }
      
      const nextRaceData = data.nextRace || data;
      console.log("Next race activated:", nextRaceData);
      setNextRace(nextRaceData);
    });

    socket.on("leaderboardUpdated", (data) => {
      console.log("Leaderboard:", data);
    });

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
      socket.off('nextRaceActivated');
      socket.off('error');
      socket.off('timer-update');
    };
  }, []);
  
  console.log("Current races value:", races);
  console.log("Current currentRace:", currentRace);
  console.log("Next race:", nextRace);
  return { races, flagMode, currentRace, nextRace };
}

export default useRaceUpdates;