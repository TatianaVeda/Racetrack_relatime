// fronetnd/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

function useTimer({ socketURL = 'http://localhost:3000', apiURL = 'http://localhost:3000/race-countdown' } = {}) {
  const [timer, setTimer] = useState(0);
  const [error, setError] = useState(null);
  const socket = io(socketURL);

  // formatting time to mm:ss
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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

  return { timer: formatTime(timer), rawTimer: timer, error };
}

export default useTimer;
