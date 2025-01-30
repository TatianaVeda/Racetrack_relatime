// frontend/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

function useTimer({ socketURL = 'http://localhost:3000', apiURL = 'http://localhost:3000/race-countdown' } = {}) {
  const [timer, setTimer] = useState(null);
  const [ socket, setSocket ] = useState(null);

  // formatting time to mm:ss
  const formatTime = (seconds) => {
    if (seconds === null) return "Loading...";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const newSocket = io(socketURL, { transports: ['websocket'] });
    setSocket(newSocket);

    newSocket.on('timerUpdate', (remainingTime) => { 
      setTimer(remainingTime);
    });

    newSocket.on('timerStopped', () => {
      setTimer(0); // reset timer when stopped
    });

    newSocket.on('raceFinished', () => {
      setTimer(0); // reset timer when race is finished
      alert('Race completed!');
    });

    return () => {
      newSocket.disconnect();
    };
  }, [socketURL]);

  return { timer: formatTime(timer) };
}

export default useTimer;
