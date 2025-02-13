// frontend/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import socket from '../config/socket';

function useTimer() { // custom hook to manage the timer state
  const [timer, setTimer] = useState(0); 

  // formatting time to mm:ss
  const formatTime = (seconds) => {
    if (seconds === null) return "Loading...";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    // listens to timer updates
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

  return { timer: formatTime(timer) };
}

export default useTimer;

