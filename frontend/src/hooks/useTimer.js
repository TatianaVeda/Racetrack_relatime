// frontend/src/hooks/useTimer.js

import { useState, useEffect } from 'react';
import socket from '../config/socket.js';

const useTimer = () => {
  const [raceTime, setRaceTime] = useState(0);
  const [isRaceRunning, setIsRaceRunning] = useState(false);
  const [lapTime, setLapTime] = useState(0);
  const [isLapRunning, setIsLapRunning] = useState(false);
  const [lapTimes, setLapTimes] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleTimerUpdate = ({ type, time, isRunning }) => {
      try {
        if (type === 'race') {
          setRaceTime(time);
          setIsRaceRunning(isRunning);
        } else if (type === 'lap') {
          setLapTime(time);
          setIsLapRunning(isRunning);
        }
      } catch (err) {
        setError('Error updating timer');
      }
    };

    // Handle lap completion and store lap times
    const handleLapFinished = (lapDuration) => {
      setLapTimes((prevLapTimes) => [...prevLapTimes, lapDuration]); // Save finished lap time
      setLapTime(0); // Reset lap timer for next lap
    };

    const handleTimerFinished = () => {
      alert('Race Finished!');
      setIsRaceRunning(false);
      setRaceTime(0);
    };

    const handleStopTimer = () => {
      setRunning(false);
      clearInterval(timerInterval);
      console.log("Race timer stopped.");
    }

    socket.on('timer-update', handleTimerUpdate);
    socket.on('lap-finished', handleLapFinished);
    socket.on('timer-finished', handleTimerFinished);
    socket.on('stop-timer', handleStopTimer);

    return () => {
      socket.off('timer-update');
      socket.off('lap-finished');
      socket.off('timer-finished');
      socket.off('stop-timer');
    };
  }, []);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  console.log("Formatted time")
  return {
    raceTime,
    formattedRaceTime: formatTime(raceTime),
    isRaceRunning,
    lapTime: formatTime(lapTime),
    isLapRunning,
    lapTimes: lapTimes.map(formatTime),
    error,
  };
};

export default useTimer;