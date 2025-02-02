import React, { useState } from "react";
import TimerDisplay from "../components/TimerDisplay";
import styles from "../styles/raceCountdown.module.css";
import useTimer from '../hooks/useTimer';

const RaceCountdown = ({ raceId }) => {
    const { timer } = useTimer();

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>Countdown of race time</h1>
            <TimerDisplay timer={timer} />
        </div>
    );
};
  
export default RaceCountdown;
  