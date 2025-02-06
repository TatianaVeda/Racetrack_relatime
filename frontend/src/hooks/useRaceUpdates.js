// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

function useRaceUpdates() { 
  const [races, setRaces] = useState([]); 

  useEffect(() => { // subscribe to socket events
    if (!socket.connected) {
      socket.connect();
    }
    
    socket.on('raceAdded', race => {  // listen for raceAdded events
      setRaces(prev => [...prev, race]); // add the new
    });

    socket.on('nextRaceUpdate', updatedRace => { 
      setRaces(prev => 
        prev.map(race => (race.id === updatedRace.id ? updatedRace : race))
      );
    });

    socket.on('raceDeleted', ({ id }) => {  // listen for raceDeleted events
      setRaces(prev => prev.filter(race => race.id !== id)); // remove deleted race
    });
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('nextRaceUpdate');
      socket.off('raceDeleted');
      socket.disconnect();
    };
    
  }, []);

  return races; 
}

export default useRaceUpdates;
