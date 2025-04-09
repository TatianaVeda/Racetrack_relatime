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
    const handleTimerUpdate = ({ type, time, isRunning }) => {
      try {
        if (type === 'race') {
          console.log("Race timer update:", time, isRunning);
          setRaceTime(time);
          setIsRunning(isRunning);
          //setIsLapRunning(isLapRunning);
          
          // Clear any existing timer and start a new countdown if race is running
        //if (isRunning && time > 0) {
          //if (raceTimerRef.current) clearInterval(raceTimerRef.current);
          
          //raceTimerRef.current = setInterval(() => {
            /* setRaceTime(prevTime => {
              if (prevTime <= 1) {
               // clearInterval(raceTimerRef.current);
                setIsRaceRunning(false);
                return 0;
              }
              return prevTime - 1;
            });
          }, 1000);
         } */
        } else if (type === 'lap') {
          console.log("Lap timer update:", time, isRunning);
          setLapTime(time);
          setIsLapRunning(isLapRunning);
        }
      } catch (err) {
        console.error("Error handling timer update:", err);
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
      setIsRunning(false);
    };

   
    socket.on('timer-update', handleTimerUpdate);
    socket.on('lap-finished', handleLapFinished);
    //socket.on('lapCopleted', handleLapFinished);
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
      setIsRunning(false); //setTimer(0);  reset timer when race is finished 
      setRaceTime(0);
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
      socket.off('timer-update', handleTimerUpdate);
      socket.off('lap-finished', handleLapFinished);
      //socket.off('lapCompleted', handleLapFinished);
      socket.off('timer-finished', handleTimerFinished);
      socket.off('stop-timer', handleStopTimer);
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
  setIsRunning, isRunning,    
  lapTime: formatTime(lapTime),
  setIsLapRunning, isLapRunning,  
  lapTimes: lapTimes.map(formatTime),
  //raceFinished,
  error,
  };
};
export default useTimer;

