import React from 'react';
import { useTimer } from '../hooks/useTimer';

const TimerDisplay = () => {
  const { formattedTime, error } = useTimer();

  return (
    <div className="timer-display">
      <h2>Race Timer</h2>
      <div className="timer">{formattedTime}</div>
      {error && <div className="error-message">{error}</div>}
    </div>
  );
};

export default TimerDisplay; 