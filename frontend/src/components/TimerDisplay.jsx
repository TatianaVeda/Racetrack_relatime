// frontend/src/components/TimerDisplay.jsx

import React from 'react';
import useTimer from '../hooks/useTimer.js';
import styles from "../styles/raceCountdown.module.css";

function TimerDisplay() { 
  const {formattedRaceTime,  raceTime, isRunning, error } = useTimer(); // current timer value

  if (error) {
    return <div>Error: {error}</div>;
  }
  return (
    <div className={styles.timerContainer}>
      <h2 className={styles.timerTitle}>Race Timer</h2>
      <div className={styles.timerDisplay}>{formattedRaceTime}</div>
      <p>{isRunning ? "Race in Progress" : "Race Finished"}</p>
    </div>
  );
}

export default TimerDisplay;
