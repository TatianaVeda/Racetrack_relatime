// fronetnd/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

<<<<<<< HEAD
const socket = io('http://localhost:5000');
=======
//const socket = io('http://localhost:3000');
const socket = io(process.env.REACT_APP_API_URL);
>>>>>>> main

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

