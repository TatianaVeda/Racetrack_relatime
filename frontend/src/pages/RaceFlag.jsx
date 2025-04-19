import React, { useState, useEffect } from 'react';
import { connectAsPublic } from '../config/socket';
import { useRaceUpdates } from '../hooks/useRaceUpdates';

const RaceFlag = () => {
  const { raceStatus } = useRaceUpdates();
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Connect as a public role (no auth needed)
    const socket = connectAsPublic('race-driver');
    
    // Set loading to false once the socket connection is established
    socket.on('connect', () => {
      setLoading(false);
    });
    
    // Clean up listeners on unmount
    return () => {
      socket.off('connect');
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => {
        console.error(`Error attempting to enable full-screen mode: ${e.message}`);
      });
      setFullscreenMode(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setFullscreenMode(false);
      }
    }
  };

  if (loading) {
    return <div>Loading race flag...</div>;
  }

  // Determine flag color and class
  const getFlagClass = () => {
    switch (raceStatus.mode) {
      case 'Safe': return 'green';
      case 'Hazard': return 'yellow';
      case 'Danger': return 'red';
      case 'Finish': return 'checkered';
      default: return 'red';
    }
  };

  return (
    <div className={`race-flag-display ${fullscreenMode ? 'fullscreen' : ''}`}>
      <div className="flag-header">
        <h1>Race Flag</h1>
        <button className="fullscreen-btn" onClick={toggleFullscreen}>
          {fullscreenMode ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>
      </div>
      
      <div className={`flag ${getFlagClass()}`}>
        {raceStatus.mode === 'Finish' ? (
          <div className="checkered-flag">
            <div className="checkered-pattern"></div>
          </div>
        ) : (
          <div className={`solid-flag ${getFlagClass()}`}></div>
        )}
      </div>
      
      <div className="flag-status">
        <h2>Current Flag: {raceStatus.mode}</h2>
      </div>
    </div>
  );
};

export default RaceFlag; 