// frontend/src/hooks/useRaceUpdates.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io(process.env.REACT_APP_API_URL, {
  reconnectionAttempts: 5,  //try to reconnect 5 times before failing
  reconnectionDelay: 5000,   //wait 5s before retrying
  transports: ["websocket"],
});

function useRaceUpdates() { 
  const [races, setRaces] = useState([]);
  const [flagMode, setFlagMode] = useState([]); // 'Safe'

  useEffect(() => { // subscribe to socket events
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
    
    socket.on('raceModeUpdate', (data) => { // subscribe on race mode updating
        setFlagMode(data.mode); // update flag mode
      });
    
    return () => { // cleanup on unmount
      socket.off('raceAdded');
      socket.off('nextRaceUpdate');
      socket.off('raceDeleted');
      socket.off('raceModeUpdate');
    };
  }, []);

  return { races, flagMode }; 
}

export default useRaceUpdates;

