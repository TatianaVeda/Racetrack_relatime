// frontend/src/hooks/useRaceUpdates.js
import socket from '../config/socket.js';
import { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';
import axios from 'axios';
//const socket = io(process.env.REACT_APP_API_URL);


function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState ([]); // (null)
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);

  useEffect(() => { // subscribe to socket events
    console.log("Initial races value:", races);
/* 
    axios.get(`${process.env.REACT_APP_API_URL}/race-control`, { //process.env.REACT_APP_API_URL +`/race-control`, {
      headers: { 
        'x-access-key': process.env.REACT_APP_RACE_CONTROL_KEY,
        'Content-Type': 'application/json',
       }
    })
    .then(response => {
      console.log("Fetched race data:", response.data);
      const fetchedRaces = response.data.races;
      setRaces(Array.isArray(fetchedRaces) ? fetchedRaces : []);
    })
    .catch(error => console.error("Error fetching race data:", error));
    setRaces([]); */
  
    /* if (!socket.connected) {
      socket.connect();
    };  */
    
    socket.on('raceAdded', (race) => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', (updatedRace) => { 
      setRaces(prev => 
        prev.map((race) => (race.id === updatedRace.id ? updatedRace : race))
      );
    });

    socket.on('raceDeleted', ({ id  }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
    });

    //socket.on('updateMode', (mode) => {
    //getFlagStyle(flagMode); // update flag mode
    // subscribe on race mode updating
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);  
      setFlagMode(data.mode);    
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
      //socket.disconnect();
    };
  }, [races, flagMode, currentRace, nextRace]);

  console.log("Current races value:", races);
  
  return { races, flagMode, currentRace, nextRace }; 
};
  export default useRaceUpdates; 
/* 
  useEffect(() => { 
    const createRace = () => {
    socket.emit("createRace");
  };
  const addCarToRace = (id) => {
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



