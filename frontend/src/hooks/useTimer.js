// frontend/src/hooks/useTimer.js

import { useEffect, useState } from 'react';
import socket from '../config/socket.js';

//const socket = io(process.env.REACT_APP_API_URL);

//function useTimer() { // custom hook to manage the timer state
  //const [timer, setTimer] = useState(0); 
  
const useTimer = () => {
  const [raceTime, setRaceTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [lapTime, setLapTime] = useState(0);
  const [isLapRunning, setIsLapRunning] = useState(false);
  const [lapTimes, setLapTimes] = useState([]);
  const [error, setError] = useState(null);
  //const [raceFinished, setRaceFinished] = useState(false);
  //const [formattedRaceTime] = useState('00:00');

    // Use refs to keep track of timer intervals
    //const raceTimerRef = useRef(null);
    //const lapTimerRef = useRef(null);

  useEffect(() => {
    const handleTimerUpdate = (data) => {
      try {
        console.log("Timer update received in useTimer:", data);
        
        if (data.type === 'race') {
          console.log("Race timer update:", data.time, data.isRunning);
          setRaceTime(data.time);
          setIsRunning(data.isRunning);
        } 
        else if (data.type === 'lap') {
          setLapTime(data.time);
          setIsLapRunning(data.isRunning);
        }
        else if (data.timeRemaining !== undefined) {
          console.log("Race timer update (alt format):", data.timeRemaining, data.isRunning);
          setRaceTime(data.timeRemaining);
          setIsRunning(data.isRunning || false);          
          
          setIsLapRunning(data.isRunning || false);
        }
        else {
          console.log("Simple timer update:", data.isRunning);
          setIsRunning(data.isRunning || false);
          setIsLapRunning(data.isRunning || false);
        }
      } catch (err) {
        console.error("Error in handleTimerUpdate:", err);
        setError('Error updating timer');
      }
    };    
    
    const handleTimerFinished = () => {
      alert('Race Finished!');
      console.log("Race finished");
      setIsRunning(false);
      //setRaceTime(0);
      //setRaceFinished(true);
     /*  if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
      } */
    };

    const handleStopTimer = () => {
      console.log("Stop timer event received");
      /* if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
        raceTimerRef.current = null;
      }
      if (lapTimerRef.current) {
        clearInterval(lapTimerRef.current);
      } */
      // Reset race time to 0 and stop running state
      setIsRunning(false);
      setRaceTime(0);
    };
    
    // Handle lap completion and store lap times
   /*  const handleLapFinished = (data) => {
      setLapTimes(prev => [...prev, data.time]); // Save finished lap time
      setLapTime(0); // Reset lap timer for next lap
    }; */

    const handleLapFinished = (lapDuration) => {
      console.log("Lap finished:", lapDuration);
      setLapTimes((prevLapTimes) => [...prevLapTimes, lapDuration]); // Save finished lap time
      setLapTime(0); // Reset lap timer for next lap
    };

    socket.on('timer-update', handleTimerUpdate);
    socket.on('lap-finished', handleLapFinished);
    socket.on('timer-finished', handleTimerFinished);
    socket.on('stop-timer', handleStopTimer);
    // Special direct handler for timer-stopped to ensure immediate response
   /*  socket.on('timer-stopped', () => {
      console.log("Timer-stopped event received - stopping timer immediately");
      handleStopTimer();
    }); */

   /* socket.on('timerUpdate', (remainingTime) => { 
      setTimer(remainingTime);
    });

    socket.on('timerStopped', () => {
      setTimer(0); // reset timer when stopped
    });*/

    socket.on('raceFinished', () => {
      //setTimer(0);  reset timer when race is finished 
      //setRaceTime(0);
      alert('Race completed!');
    });
    
  /*   socket.on('raceCompleted', (data) => {
      console.log("Race completed event received - stopping timer immediately");
      handleStopTimer();
      setRaceFinished(true);
    }); */

    return () => {
      /* socket.off('timerUpdate');
      socket.off('timerStopped'); 
      */
      socket.off('timer-update');
      socket.off('lap-finished');
      socket.off('timer-finished');
      socket.off('stop-timer');
      socket.off('timer-finished');
      socket.off('raceFinished');

      // Clean up any running timers
      //if (raceTimerRef.current) clearInterval(raceTimerRef.current);
      //if (lapTimerRef.current) clearInterval(lapTimerRef.current);
    }; //raceFinished
  }, []);

const formatTime = (seconds) => {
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

