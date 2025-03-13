import React from 'react';
import socket from '../config/socket.js'; // Import the shared socket instance

const LapLineTracker = ( isLapRunning ) => {
  return (
    <div>
      <h2>Lap Line Tracker</h2>
      <button onClick={() => socket.emit('lap-completed')} disabled={!isLapRunning}>Record Lap</button>
    </div>
  );
};

export default LapLineTracker;
