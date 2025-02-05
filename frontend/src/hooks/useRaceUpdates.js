// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

<<<<<<< HEAD
//const socket = io('http://localhost:3000');
const socket = io(process.env.REACT_APP_API_URL);

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState('Safe');  

  useEffect(() => { // subscribe to socket events
    socket.on('raceAdded', (race) => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', (updatedRace) => { 
      setRaces(prev => 
        prev.map((race) => (race.id === updatedRace.id ? updatedRace : race))
=======
const socket = io('http://localhost:3000');

function useRaceUpdates() { 
  const [races, setRaces] = useState([]); 

  useEffect(() => { // subscribe to socket events
    socket.on('raceAdded', race => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', updatedRace => { 
      setRaces(prev => 
        prev.map(race => (race.id === updatedRace.id ? updatedRace : race))
>>>>>>> origin/main
      );
    });

    socket.on('raceDeleted', ({ id }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
    });
<<<<<<< HEAD

    // subscribe on race mode updating
    socket.on('raceModeUpdate', (data) => {
        setFlagMode(data.mode); // update flag mode
      });
=======
>>>>>>> origin/main
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
<<<<<<< HEAD
      socket.off('raceModeUpdate');
    };
  }, []);

  return { races, flagMode }; 
}

export default useRaceUpdates;
=======
    };
  }, []);

  return races; 
}

export default useRaceUpdates;
>>>>>>> origin/main
