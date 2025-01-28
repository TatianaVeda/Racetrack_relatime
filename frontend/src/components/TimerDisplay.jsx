// frontend/src/components/TimerDisplay.jsx

import React from 'react';
import useTimer from '../hooks/useTimer';

function TimerDisplay() { 
  const { timer, error, rawTimer } = useTimer(); // current timer value

  if (error) {
    return <div>Error: {error}</div>;
  }
  
  return (
    <div className="timer-container">
      <h2 className="timer-title">Race Timer</h2>
      <div className="timer-display">{timer}</div>
    </div>
  );
}

export default TimerDisplay;
