// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000'); //WebSocket (io) should connect to the backend running on port 5000

function useRaceUpdates() { 
  const [races, setRaces] = useState([]); 

  useEffect(() => { // subscribe to socket events
    socket.on('raceAdded', race => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('raceUpdated', updatedRace => { 
      setRaces(prev => 
        prev.map(race => (race.id === updatedRace.id ? updatedRace : race))
      );
    });

    socket.on('raceDeleted', ({ id }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
    });
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
    };
  }, []);

  return races; 
}

export default useRaceUpdates;
