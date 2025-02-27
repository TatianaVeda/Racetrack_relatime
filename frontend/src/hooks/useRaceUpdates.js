// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const socket = io(API_URL);

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null); // 'Safe'
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);

  useEffect(() => { // subscribe to socket events
    console.log("Initial races value:", races);

    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

    axios.get(`${API_URL}/api/front-desk`, {
      headers: { "x-access-key": localStorage.getItem("accessKey") }
    })
    .then(response => {
      console.log("Fetched race data:", response.data);
      const fetchedRaces = response.data.races;
      setRaces(Array.isArray(fetchedRaces) ? fetchedRaces : []);
    })
    .catch(error => console.error("Error fetching race data:", error));
    setRaces([]);
    
    if (!socket.connected) {
      socket.connect();
    }

    socket.on('raceAdded', (race) => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', (updatedRace) => { 
      setRaces(prev => 
        prev.map((race) => (race.id === updatedRace.id ? updatedRace : race))
      );
    });

    socket.on('raceDeleted', ({ id }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
    });
    // subscribe on race mode updating
    socket.on('raceModeUpdate', (data) => {
        setFlagMode(data.mode); // update flag mode
      });
     
    socket.on('currentRaceUpdated', (race) => {
      setCurrentRace(race);
    });

    socket.on('nextRaceActivated', (race) => {
      setNextRace(race);
    });    
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
      socket.disconnect();
    };
  }, []);

  console.log("Current races value:", races);
  
  return { races, flagMode, currentRace, nextRace }; 
}

export default useRaceUpdates;

