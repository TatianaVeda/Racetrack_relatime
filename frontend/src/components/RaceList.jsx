import React, { useState, useEffect } from 'react';
import { getSocket } from '../config/socket';

const RaceList = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const socket = getSocket();
    
    // Handle initial data
    socket.on('init', (data) => {
      setSessions(data.allSessions || []);
      setLoading(false);
    });
    
    // Handle session updates
    socket.on('sessions:update', (data) => {
      setSessions(data.sessions || []);
    });
    
    // Handle errors
    socket.on('error', (data) => {
      setError(data.message);
    });
    
    // Clean up listeners on unmount
    return () => {
      socket.off('init');
      socket.off('sessions:update');
      socket.off('error');
    };
  }, []);

  if (loading) {
    return <div>Loading race sessions...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (sessions.length === 0) {
    return <div>No upcoming race sessions.</div>;
  }

  return (
    <div className="race-list">
      <h2>Upcoming Races</h2>
      <ul>
        {sessions.map((session) => (
          <li key={session.id} className="race-session">
            <h3>{session.name}</h3>
            <div className="drivers-list">
              <h4>Drivers:</h4>
              {session.drivers.length === 0 ? (
                <p>No drivers assigned yet</p>
              ) : (
                <ul>
                  {session.drivers.map((driver) => (
                    <li key={driver.id}>
                      <span className="car-number">Car #{driver.carNumber}</span>: {driver.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RaceList; 