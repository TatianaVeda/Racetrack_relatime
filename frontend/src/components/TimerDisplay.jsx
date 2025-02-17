// frontend/src/components/TimerDisplay.jsx

import React from 'react';
import useTimer from '../hooks/useTimer';
import styles from "../styles/raceCountdown.module.css";

function TimerDisplay() { 
  const { raceTime, isRaceRunning, error } = useTimer(); // current timer value

  if (error) {
    return <div>Error: {error}</div>;
  }
  
  return (
    <div className={styles.timerContainer}>
      <h2 className={styles.timerTitle}>Race Timer</h2>
      <div className={styles.timerDisplay}>{raceTime}</div>
      <p>{isRaceRunning ? "Race in Progress" : "Race Finished"}</p>
    </div>
  );
}

export default TimerDisplay;
