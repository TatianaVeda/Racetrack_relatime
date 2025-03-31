import { useEffect, useState, useCallback } from 'react';
import socket from '../config/socket.js';
import { updateRaceSessions } from '../utils/raceSessionUtils.js';
/**
 * Custom hook for managing race data updates from websockets
 * @returns {Object} Race data and update functions
 */
function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null);
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);
  const refreshRaces = useCallback(() => {
    updateRaceSessions();
  }, []);
  useEffect(() => { 
    console.log("Setting up race data connection");
    if (!socket.connected) {
      socket.connect();
    } 
    updateRaceSessions();
    const handleInitialRaceData = (data) => {
      console.log("Received initial race data:", data);
      setRaces(data.races || []);
      
      // Make sure we set the flag mode from the server
      if (data.flagMode) {
        console.log("Setting initial flag mode from server:", data.flagMode);
        setFlagMode(data.flagMode);
      }
      
      setCurrentRace(data.currentRace || null);
      setNextRace(data.nextRace || null);
    };
    socket.on("initialRaceData", handleInitialRaceData);
    socket.on('raceAdded', (race) => {
      console.log("Race added event received:", race);
      if (!race || !race.id) {
        console.warn("Received invalid race object:", race);
        return;
      }
      setRaces(prev => {
        const exists = prev.some(existingRace => existingRace.id === race.id);
        if (exists) {
          console.log("Race already exists, not adding duplicate", race.id);
          return prev;
        }
        console.log("Adding new race to state:", race);
        return [...prev, race];
      });
    });
    socket.on('raceUpdated', (updated) => { 
      if (!updated || !updated.id) {
        console.warn("raceUpdated received null or invalid object", updated);
        return;
      }
      console.log("Received raceUpdated event:", updated);
      setRaces(prev => prev.map((race) => (race.id === updated.id ? updated : race)));
    });
    socket.on('raceDeleted', ({ id }) => {
      console.log("Race deleted, id:", id);
      setRaces(prev => prev.filter(race => race.id !== id));
      if (currentRace && currentRace.id === id) {
        setCurrentRace(null);
      }
      if (nextRace && nextRace.id === id) {
        setNextRace(null);
      }
    }); 
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);
    });
    socket.on('currentRaceUpdated', (race) => {
      console.log("Current race updated in useRaceUpdates:", race);
      if (race && race.id) {
        console.log("Race status:", race.status, "Race isRunning:", race.isRunning);
        setCurrentRace(race);
        setRaces(prev => prev.map(r => r.id === race.id ? race : r));
      } else {
        console.log("Setting currentRace to null");
        setCurrentRace(null);
      }
    });
    socket.on('raceCompleted', (data) => {
      console.log("Race completed event received in useRaceUpdates:", data);
      if (data && data.id) {
        setRaces(prev => prev.map(race => 
          race.id === data.id 
            ? { ...race, status: 'finishing', isRunning: false } 
            : race
        ));
        console.log("Race is now in finishing state, waiting for cars to return");
      }
    });
    socket.on('raceSessionEnded', (data) => {
      console.log("Race session ended event received:", data);
      if (data && data.id) {
        setRaces(prev => prev.filter(race => race.id !== data.id));
        if (currentRace && currentRace.id === data.id) {
          setCurrentRace(null);
        }
      }
    });
    const handleNextRaceActivated = (race) => {
      console.log("Next race activated:", race);
      setNextRace(race);
    };
    socket.on('nextRaceActivated', handleNextRaceActivated);
    socket.on('errorMsg', (error) => {
      console.error("Socket error:", error);
      if (typeof error === 'string') {
        alert(`Error: ${error}`);
      } else if (error && error.message) {
        alert(`Error: ${error.message}`);
      } else {
        alert('An unexpected error occurred');
      }
    });
    return () => {
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off('raceCompleted');
      socket.off('raceSessionEnded');
      socket.off('nextRaceActivated', handleNextRaceActivated);
      socket.off('errorMsg');
    };
  }, []);
  return { 
    races, 
    flagMode, 
    currentRace, 
    nextRace,
    setCurrentRace,
    refreshRaces
  };
}
export default useRaceUpdates;
