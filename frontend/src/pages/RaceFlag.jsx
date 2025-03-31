import socket from '../config/socket.js';
import React, { useEffect, useState } from 'react';
const RaceFlag = () => {
  const [mode, setMode] = useState('Danger'); // Default to Danger
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    socket.on('raceModeUpdate', (data) => {
      console.log('Race mode updated:', data.mode);
      setMode(data.mode);
    });
    return () => socket.off('raceModeUpdate'); // Cleanup on unmount
  }, []);    
  const getFlagStyle = () => { 
    switch (mode) {
      case 'Safe':
        return { backgroundColor: 'green' };
      case 'Hazard':
        return { backgroundColor: 'yellow' };
      case 'Danger':
        return { backgroundColor: 'red' };
      case 'Finish':
        return { 
          backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', 
          backgroundSize: 'cover',
        };
      default:
        return { backgroundColor: 'red' }; // Default to Danger
    }
  };
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };
  const getFlagDescription = () => {
    switch (mode) {
      case 'Safe':
        return 'Green Flag - Safe to race';
      case 'Hazard':
        return 'Yellow Flag - Proceed with caution';
      case 'Danger':
        return 'Red Flag - Stop racing immediately';
      case 'Finish':
        return 'Checkered Flag - Race is finished, return to pit lane';
      default:
        return 'Red Flag - Stop racing immediately';
    }
  };
  return (
    <div style={{ height: '100%', width: '100%', position: 'relative' }}>
      {/* Flag display */}
      <div 
        style={{ 
          ...getFlagStyle(), 
          height: fullscreen ? '100vh' : '80vh', 
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          transition: 'all 0.3s ease'
        }}
      >
        {/* Optional: Add text description of the flag for accessibility */}
        <p style={{ 
          position: 'absolute', 
          top: '10px', 
          left: '10px',
          color: mode === 'Hazard' ? 'black' : 'white',
          backgroundColor: 'rgba(0,0,0,0.3)',
          padding: '5px 10px',
          borderRadius: '5px',
          fontSize: '18px'
        }}>
          {getFlagDescription()}
        </p>
      </div>
      {/* Fullscreen button */}
      <button 
        onClick={toggleFullscreen}
        style={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          padding: '10px 20px',
          backgroundColor: '#333',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        {fullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
      </button>
    </div>
  );
};
export default RaceFlag;
