// fronetnd/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

function useTimer({ socketURL = 'http://localhost:3000', apiURL = 'http://localhost:3000/race-countdown' } = {}) {
  const [timer, setTimer] = useState(0); // Timer value in seconds
  const [error, setError] = useState(null); // Track errors
  const socket = io(socketURL);

  useEffect(() => {
    socket.on('timerUpdate', (remainingTime) => { 
      setTimer(remainingTime);
    });

    socket.on('timerStopped', () => {
      setTimer(0); // reset timer when stopped
    });

    socket.on('raceFinished', () => {
      setTimer(0); // reset timer when race is finished
      alert('Race completed!');
    });

    return () => {
      socket.off('timerUpdate');
      socket.off('timerStopped');
      socket.off('raceFinished');
    };
  }, []);

  return timer;
}

export default useTimer;
