import { useState, useEffect } from 'react';
import { getSocket, connectAsPublic } from '../config/socket';

// Custom hook for the timer functionality
export const useTimer = () => {
  const [remainingTime, setRemainingTime] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    let socket;
    
    try {
      // Try to get existing socket or create a new one
      try {
        socket = getSocket();
      } catch (err) {
        // If no socket exists, create a new one
        socket = connectAsPublic('guest');
      }
      
      // Handle initial data
      socket.on('init', (data) => {
        if (data.raceStatus) {
          setRemainingTime(data.raceStatus.remainingTime);
        }
      });
      
      // Handle timer updates
      socket.on('timer:update', (data) => {
        setRemainingTime(data.remaining);
      });
      
      // Handle errors
      socket.on('error', (data) => {
        setError(data.message);
      });
    } catch (err) {
      console.error('Error initializing socket in useTimer:', err);
      setError('Failed to connect to server');
    }
    
    // Clean up listeners on unmount
    return () => {
      if (socket) {
        socket.off('init');
        socket.off('timer:update');
        socket.off('error');
      }
    };
  }, []);

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return { 
    remainingTime, 
    formattedTime: formatTime(remainingTime), 
    error 
  };
}; 