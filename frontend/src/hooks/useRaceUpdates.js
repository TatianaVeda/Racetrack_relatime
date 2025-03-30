// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';

let races = [];

const useRaceUpdates = () => { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null);
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);
  
  useEffect(() => {
    socket.emit("requestRaces");

    const handleRaceData = (data) => {
      //console.log("Received race data:", data);
      if (data?.races) setRaces(data.races);
    };
    
    const handleInitialRaceData = (data) => {
      console.log('Received initial race data:', data);
      if (data.races) setRaces(data.races);
      if (data.currentRace) setCurrentRace(data.currentRace);
      if (data.nextRace) setNextRace(data.nextRace);
    };

    const handleNextRaceActivated = (race) => {
      if (!race || !race.id) {
        console.warn("raceUpdated received invalid data", race);
        return;
      }
      console.log("Next race activated:", race);
      setNextRace(race);
      setCurrentRace(race);
      localStorage.setItem("nextRace", JSON.stringify(race));
    };

    socket.on("raceData", handleRaceData);
    socket.on("initialRaceData", handleInitialRaceData);
    socket.on('nextRaceActivated', handleNextRaceActivated);

    socket.on('raceAdded', (data) => {
      console.log('Race added:', data);
      setRaces(prev => [...prev, data]);
    });
 
    socket.on('raceUpdated', (data) => {
      console.log('Race updated:', data);
      setRaces(prev => 
        prev.map(race => race.id === data.id ? data : race)
      );
    });

    socket.on('raceDeleted', ({ id  }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
      console.log("Race deleted, id:", id);
    }); 

    socket.on('racesUpdated', (updatedRaces) => { //full race list updates
      //console.log('Full race list updated:', updatedRaces);
      setRaces(updatedRaces);
    });
 
    socket.on('raceModeUpdate', (data) => {
      setFlagMode(data.mode);  
    });
         
    socket.on('currentRaceUpdated', (race) => {
      console.log('Current race updated:', race);
      setCurrentRace(race);
    });

    socket.on("nextRaceActivated", (race) => {
      console.log('Next race activated:', race);
      setNextRace(race);
    });

    // socket.on("raceActivated", ({status}) => {
    //   console.log("Race started update received");
    //   setCurrentRace(prev => prev ? { ...prev, status } : prev);
    // });

    return () => { // cleanup on unmount
      socket.off("raceData", handleRaceData);
      socket.off('initialRaceData', handleInitialRaceData);
      socket.off('nextRaceActivated', handleNextRaceActivated);
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('racesUpdated');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off("nextRaceActivated");      
    };
  }, []);
  
  console.log("Current races value:", races);
  return { races, flagMode, currentRace, nextRace, setCurrentRace };
}
export default useRaceUpdates;