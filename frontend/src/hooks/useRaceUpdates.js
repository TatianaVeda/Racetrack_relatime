// frontend/src/hooks/useRaceUpdates.js
import socket from '../config/socket';
import { useEffect, useState } from 'react';
//import { io } from 'socket.io-client';

//const socket = io('http://localhost:3000');
//const socket = io(process.env.REACT_APP_API_URL);

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState(null); // 'Safe'
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace, setNextRace] = useState(null);

  useEffect(() => { // subscribe to socket events
    socket.on('raceAdded', (newRace) => {  // listen for raceAdded events
      setRaces(prev => [...prev, newRace]); // add the new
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
    socket.on('raceModeUpdated', (data) => {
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
      socket.off('raceModeUpdated');
      socket.off('currentRaceUpdated');
      socket.off('nextRaceActivated');
    };
  }, []);


  // Экшены, чтобы вызывать из компонентов
  const createRace = () => {
    socket.emit("createRace");
  };

  const addCarToRace = (id) => {
    socket.emit("addCarToRace", { id });
  };

  const editCar = (id, carIndex, newNumber, newDriver) => {
    socket.emit("editCar", { id, carIndex, newNumber, newDriver });
  };

  const deleteRace = (id) => {
    socket.emit("deleteRace", { id });
  };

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
}

export default useRaceUpdates;

