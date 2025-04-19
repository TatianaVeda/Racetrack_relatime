import React, { useState, useEffect } from 'react';
import { connectAsPublic } from '../config/socket';

const NextRace = () => {
  const [nextSession, setNextSession] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [raceInProgress, setRaceInProgress] = useState(false);
  const [loading, setLoading] = useState(true);
  const [proceedToPaddock, setProceedToPaddock] = useState(false);

  useEffect(() => {
    // Connect as a public role (no auth needed)
    const socket = connectAsPublic('race-driver');
    
    // Handle initial data
    socket.on('init', (data) => {
      setNextSession(data.nextSession);
      setCurrentSession(data.currentSession);
      setRaceInProgress(data.raceStatus?.inProgress || false);
      setLoading(false);
    });
    
    // Handle session updates
    socket.on('sessions:update', (data) => {
      setNextSession(data.nextSession);
    });
    
    // Handle race started
    socket.on('race:started', (data) => {
      setRaceInProgress(true);
      setCurrentSession(data.currentSession);
      setNextSession(data.nextSession);
      setProceedToPaddock(false);
    });
    
    // Handle race session ended
    socket.on('race:session-ended', (data) => {
      setRaceInProgress(false);
      setCurrentSession(null);
      setNextSession(data.nextSession);
      setProceedToPaddock(true);
    });
    
    // Clean up listeners on unmount
    return () => {
      socket.off('init');
      socket.off('sessions:update');
      socket.off('race:started');
      socket.off('race:session-ended');
    };
  }, []);

  if (loading) {
    return <div>Loading next race information...</div>;
  }

  return (
    <div className="next-race">
      <div className="next-race-header">
        <h1>Next Race</h1>
      </div>
      
      {proceedToPaddock && nextSession && (
        <div className="proceed-notice">
          <h2 className="blink">Attention Drivers</h2>
          <p className="proceed-text">Please proceed to the paddock for the next race.</p>
        </div>
      )}
      
      {raceInProgress ? (
        <div className="current-race">
          <h2>Current Race in Progress</h2>
          {currentSession && (
            <div className="session-info">
              <h3>{currentSession.name}</h3>
            </div>
          )}
          
          {nextSession ? (
            <div className="next-up">
              <h3>Up Next: {nextSession.name}</h3>
            </div>
          ) : (
            <p>This is the last scheduled race.</p>
          )}
        </div>
      ) : nextSession ? (
        <div className="upcoming-race">
          <h2>Upcoming Race: {nextSession.name}</h2>
          
          <div className="drivers-grid">
            <h3>Drivers & Car Assignments</h3>
            
            {nextSession.drivers.length === 0 ? (
              <p>No drivers assigned yet.</p>
            ) : (
              <table className="drivers-table">
                <thead>
                  <tr>
                    <th>Car #</th>
                    <th>Driver</th>
                  </tr>
                </thead>
                <tbody>
                  {nextSession.drivers.map((driver) => (
                    <tr key={driver.id}>
                      <td className="car-number">{driver.carNumber}</td>
                      <td className="driver-name">{driver.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div className="no-races">
          <h2>No Upcoming Races</h2>
          <p>There are no races scheduled at this time.</p>
        </div>
      )}
    </div>
  );
};

export default NextRace; 