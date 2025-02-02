// frontend/src/pages/RaceControl.jsx

import React, { useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000'); // Adjust the URL if needed

const RaceControl = () => {
  const startTimer = () => {
    socket.emit('startTimer'); // Emits the startTimer event to the server
  };

  useEffect(() => {
    socket.on('timerStarted', () => {
      console.log('Timer has started');
    });

    return () => {
      socket.off('timerStarted');
    };
  }, []);

  return (
    <div style={{ textAlign: 'center', marginTop: '50px' }}>
      <h1>Race Control Panel</h1>
      <button onClick={startTimer} style={{ padding: '10px 20px', fontSize: '16px' }}>
        Start Timer
      </button>
    </div>
  );
};

export default RaceControl;
  