// frontend/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';
  
const useTimer = () => {
  const [raceTime, setRaceTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [lapTime, setLapTime] = useState(0);
  const [isLapRunning, setIsLapRunning] = useState(false);
  const [lapTimes, setLapTimes] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleTimerUpdate = ({ type, time, isRunning }) => {
      try {
        if (type === 'race') {
          // Only log when the state changes to reduce console noise
          if (time !== raceTime || isRunning !== isRunning) {
            console.log("Race timer update:", time, isRunning);
          }
          
          setRaceTime(time);
          setIsRunning(isRunning);
          
          // If timer stopped, also stop lap timer
          if (!isRunning) {
            setIsLapRunning(false);
          }
        } else if (type === 'lap') {
          // Only log when the state changes
          if (time !== lapTime || isRunning !== isLapRunning) {
            console.log("Lap timer update:", time, isRunning);
          }
          
          setLapTime(time);
          setIsLapRunning(isRunning);
        }
      } catch (err) {
        console.error("Error handling timer update:", err);
        setError('Error updating timer');
      }
    };
    
    const handleTimerFinished = () => {
      console.log("Race finished");
      setIsRunning(false);
      setIsLapRunning(false);
    };

    const handleStopTimer = () => {
      console.log("Stop timer event received");
      setIsRunning(false);
      setRaceTime(0);
      setIsLapRunning(false);
    };
    
    const handleLapFinished = (lapDuration) => {
      console.log("Lap finished:", lapDuration);
      setLapTimes((prevLapTimes) => [...prevLapTimes, lapDuration]); 
      setLapTime(0);
    };

    const handleRaceStatusUpdate = (race) => {
      if (race && race.status === 'active') {
        // Only set running if the server says it's running
        if (race.isRunning) {
          setIsRunning(true);
        }
      } else if (race && race.status === 'completed') {
        setIsRunning(false);
        setIsLapRunning(false);
      }
    };

    socket.on('timer-update', handleTimerUpdate);
    socket.on('lap-finished', handleLapFinished);
    socket.on('timer-finished', handleTimerFinished);
    socket.on('stop-timer', handleStopTimer);
    socket.on('raceFinished', handleStopTimer);
    socket.on('currentRaceUpdated', handleRaceStatusUpdate);

    return () => {
      socket.off('timer-update', handleTimerUpdate);
      socket.off('lap-finished', handleLapFinished);
      socket.off('timer-finished', handleTimerFinished);
      socket.off('stop-timer', handleStopTimer);
      socket.off('raceFinished', handleStopTimer);
      socket.off('currentRaceUpdated', handleRaceStatusUpdate);
    };
  }, []);

const formatTime = (seconds) => {
  if (seconds === undefined || seconds === null) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

//console.log("Formatted time") 
  return {
  raceTime: raceTime || 0, 
  formattedRaceTime: formatTime(raceTime),
  isRunning,
  lapTime: formatTime(lapTime),
  isLapRunning,
  lapTimes: lapTimes.map(formatTime),
  //raceFinished,
  error,
  };
};
export default useTimer;

