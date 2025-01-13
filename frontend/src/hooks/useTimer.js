// fronetnd/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000'); //timer updates rely on WebSocket events from the backend, so the connection must point to port 5000

function useTimer() { // custom hook to manage the timer state
  const [timer, setTimer] = useState(0); 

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
