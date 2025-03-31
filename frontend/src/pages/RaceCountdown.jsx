import React from "react";
import TimerDisplay from "../components/TimerDisplay.jsx";
import styles from "../styles/raceCountdown.module.css";
const RaceCountdown = () => {
    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>Countdown of race time</h1>
            <TimerDisplay/>
        </div>
    );
};
export default RaceCountdown;
