// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

<<<<<<< HEAD
const socket = io('http://localhost:5000');
=======
//const socket = io('http://localhost:3000');
const socket = io(process.env.REACT_APP_API_URL);
>>>>>>> main

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState([]); // 'Safe'

  useEffect(() => { // subscribe to socket events
<<<<<<< HEAD
    if (!socket.connected) {
      socket.connect();
    }
    
    socket.on('raceAdded', race => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('nextRaceUpdate', updatedRace => { 
=======
    socket.on('raceAdded', (race) => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', (updatedRace) => { 
>>>>>>> main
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
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('nextRaceUpdate');
      socket.off('raceDeleted');
<<<<<<< HEAD
      socket.disconnect();
=======
      socket.off('raceModeUpdate');
>>>>>>> main
    };
    
  }, []);

  return { races, flagMode }; 
}

export default useRaceUpdates;

