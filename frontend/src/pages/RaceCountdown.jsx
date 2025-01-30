import React, { useState } from "react";
import TimerDisplay from "../components/TimerDisplay";
import styles from "../styles/raceCountdown.module.css";

const RaceCountdown = ({ raceId }) => {
    const [time, setTime] = useState(600); // 10 min

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>Countdown of race time</h1>
            <TimerDisplay
                raceId={raceId}
                headingText="Race Countdown"
                className={styles.timer}
                renderContent={(timeRemaining) => (
                    <p>{timeRemaining > 0 ? 'Prepare for the race!' : 'The race has started'}</p>
                )}
            />
        </div>
    );
};
  
export default RaceCountdown;
  