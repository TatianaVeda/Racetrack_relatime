import React, { useState, useEffect } from 'react';
import { connectAsPublic } from '../config/socket';
import { useTimer } from '../hooks/useTimer';
import { useRaceUpdates } from '../hooks/useRaceUpdates';

const RaceCountdown = () => {
  const { formattedTime } = useTimer();
  const { raceStatus } = useRaceUpdates();
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentSession, setCurrentSession] = useState(null);

  useEffect(() => {
    // Connect as a public role (no auth needed)
    const socket = connectAsPublic('race-driver');
    
    // Handle initial data
    socket.on('init', (data) => {
      setCurrentSession(data.currentSession);
      setLoading(false);
    });
    
    // Handle race started
    socket.on('race:started', (data) => {
      setCurrentSession(data.currentSession);
    });
    
    // Handle race session ended
    socket.on('race:session-ended', () => {
      setCurrentSession(null);
    });
    
    // Clean up listeners on unmount
    return () => {
      socket.off('init');
      socket.off('race:started');
      socket.off('race:session-ended');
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
    return <div>Loading race countdown...</div>;
  }

  return (
    <div className={`race-countdown ${fullscreenMode ? 'fullscreen' : ''}`}>
      <div className="countdown-header">
        <h1>Race Countdown</h1>
        <button className="fullscreen-btn" onClick={toggleFullscreen}>
          {fullscreenMode ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>
      </div>
      
      {!raceStatus.inProgress ? (
        <div className="no-race">
          <h2>No Race In Progress</h2>
          <p>The countdown will start when the next race begins.</p>
        </div>
      ) : (
        <div className="countdown-display">
          {currentSession && (
            <h2 className="race-name">{currentSession.name}</h2>
          )}
          
          <div className="timer-container">
            <h3>Time Remaining</h3>
            <div className="timer-value">{formattedTime}</div>
          </div>
          
          <div className="race-status">
            <p>Current Race Mode: <strong>{raceStatus.mode}</strong></p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RaceCountdown; 