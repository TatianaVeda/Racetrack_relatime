import { useEffect, useState, useRef } from 'react';
import socket from '../config/socket.js';

const useTimer = () => {
  const [raceTime, setRaceTime] = useState(0);
  const [lapTime, setLapTime] = useState(0);
  const [lapTimes, setLapTimes] = useState([]);
  const [isRaceRunning, setIsRaceRunning] = useState(false);
  const [isLapRunning, setIsLapRunning] = useState(false);
  const [error, setError] = useState(null);
  const [raceFinished, setRaceFinished] = useState(false);
  
  // Use refs to keep track of timer intervals
  const raceTimerRef = useRef(null);
  const lapTimerRef = useRef(null);

  useEffect(() => {
    const handleTimerUpdate = ({ type, time, isRunning }) => {
      if (type === 'race') {
        console.log("Race timer update:", time, isRunning);
        setRaceTime(time);
        setIsRaceRunning(isRunning);
        
        // Clear any existing timer and start a new countdown if race is running
        if (isRunning && time > 0) {
          if (raceTimerRef.current) clearInterval(raceTimerRef.current);
          
          raceTimerRef.current = setInterval(() => {
            setRaceTime(prevTime => {
              if (prevTime <= 1) {
                clearInterval(raceTimerRef.current);
                setIsRaceRunning(false);
                return 0;
              }
              return prevTime - 1;
            });
          }, 1000);
        }
      } else if (type === 'lap') {
        setLapTime(time);
        setIsLapRunning(isRunning);
      }
    };

    const handleTimerFinished = () => {
      console.log("Timer finished");
      setIsRaceRunning(false);
      setRaceFinished(true);
      if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
      }
    };

    const handleStopTimer = () => {
      console.log("Timer stopped event received");
      
      // Immediately stop any running timers
      if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
        raceTimerRef.current = null;
      }
      
      // Reset race time to 0 and stop running state
      setRaceTime(0);
      setIsRaceRunning(false);
    };

    const handleLapFinished = (data) => {
      setLapTimes(prev => [...prev, data.time]);
      setLapTime(0);
    };

    socket.on('timer-update', handleTimerUpdate);
    socket.on('lap-finished', handleLapFinished);
    socket.on('timer-finished', handleStopTimer);
    socket.on('stop-timer', handleStopTimer);
    // Special direct handler for timer-stopped to ensure immediate response
    socket.on('timer-stopped', () => {
      console.log("Timer-stopped event received - stopping timer immediately");
      handleStopTimer();
    });
    
    socket.on('raceCompleted', (data) => {
      console.log("Race completed event received - stopping timer immediately");
      handleStopTimer();
      setRaceFinished(true);
    });

    return () => {
      socket.off('timer-update');
      socket.off('lap-finished');
      socket.off('timer-finished');
      socket.off('stop-timer');
      socket.off('timer-stopped');
      socket.off('raceCompleted');
      
      // Clean up any running timers
      if (raceTimerRef.current) clearInterval(raceTimerRef.current);
      if (lapTimerRef.current) clearInterval(lapTimerRef.current);
    };
  }, [raceFinished]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return {
    raceTime: raceTime || 0,
    formattedRaceTime: formatTime(raceTime),
    isRaceRunning,
    lapTime: formatTime(lapTime),
    isLapRunning,
    lapTimes: lapTimes.map(formatTime),
    raceFinished,
    error,
  };
};

export default useTimer;
