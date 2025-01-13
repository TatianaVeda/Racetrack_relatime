// frontend/src/components/TimerDisplay.jsx

import React from 'react';
import useTimer from '../hooks/useTimer';

function TimerDisplay() { 
  const timer = useTimer(); // current timer value

  return (
    <div>
      <h2>Race Timer</h2>
      <p>Time Remaining: {timer} seconds</p>
    </div>
  );
}

export default TimerDisplay;
