import React from "react";
import TimerDisplay from "../components/TimerDisplay";

const RaceCountdown = ({ raceId }) => {
    return (
        <div>
            <h1>Countdown of race time</h1>
            <TimerDisplay
                raceId={raceId}
                headingText="Race Countdown"
                renderContnet={(timeRemaining) => (
                    <p>{timeRemaining > 0 ? 'Prepare for the race!' : 'The race has started'}</p>
                )}
            />
        </div>
    );
};
  
export default RaceCountdown;
  