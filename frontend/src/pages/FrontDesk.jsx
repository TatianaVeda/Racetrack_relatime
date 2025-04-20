import React, { useState, useEffect } from 'react';
import { getSocket } from '../config/socket';

const FrontDesk = ({ socket }) => {
  const [sessions, setSessions] = useState([]);
  const [newSessionName, setNewSessionName] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newCarNumber, setNewCarNumber] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingDriver, setEditingDriver] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [assignCarNumber, setAssignCarNumber] = useState('');
  const [assignDriverId, setAssignDriverId] = useState('');
  const [currentSession, setCurrentSession] = useState(null);
  
  useEffect(() => {
    if (socket) {
      console.log(`FrontDesk: Socket received, requesting initial state`);
      socket.emit('request:init');
    }
  }, [socket]);
  
  useEffect(() => {
    // Use the socket passed as prop if available, otherwise try to get it from the socket module
    const socketToUse = socket || (() => {
      try {
        return getSocket();
      } catch (err) {
        console.error('Error getting socket:', err);
        setError('Socket connection error. Please refresh the page.');
        setLoading(false);
        return null;
      }
    })();
    
    if (!socketToUse) return;
    
    console.log('Setting up socket listeners in FrontDesk');
    
    // Handle initial data
    socketToUse.on('init', (data) => {
      console.log('Received init data:', data);
      setSessions(data.allSessions || []);
      setCurrentSession(data.currentSession);
      
      if (data.allSessions && data.allSessions.length > 0) {
        // Select first session that's not the current session
        const availableSessions = data.allSessions.filter(s => 
          !data.currentSession || s.id !== data.currentSession.id
        );
        
        if (availableSessions.length > 0) {
          setSelectedSessionId(availableSessions[0].id);
        } else {
          setSelectedSessionId(null);
        }
      } else {
        setSelectedSessionId(null);
      }
      
      setLoading(false);
    });
    
    // Handle session updates
    socketToUse.on('sessions:update', (data) => {
      console.log('Received sessions update:', data);
      setSessions(data.sessions || []);
      
      // If the selected session was removed, select the first available session
      if (data.sessions && data.sessions.length > 0) {
        if (!data.sessions.some(s => s.id === selectedSessionId)) {
          setSelectedSessionId(data.sessions[0].id);
        }
      } else {
        setSelectedSessionId(null);
      }
    });
    
    // Handle race started
    socketToUse.on('race:started', (data) => {
      console.log('Received race started event:', data);
      setCurrentSession(data.currentSession);
      
      // If the session that started was the selected one, select another one
      if (data.currentSession && data.currentSession.id === selectedSessionId) {
        const availableSessions = sessions.filter(s => s.id !== data.currentSession.id);
        if (availableSessions.length > 0) {
          setSelectedSessionId(availableSessions[0].id);
        } else {
          setSelectedSessionId(null);
        }
      }
    });
    
    // Handle race ended
    socketToUse.on('race:session-ended', (data) => {
      console.log('Received race ended event:', data);
      setCurrentSession(null);
      
      // Update the sessions list with the newest data
      if (data.sessions) {
        setSessions(data.sessions);
      }
      
      // Select the first available session if there is one
      if (data.sessions && data.sessions.length > 0) {
        setSelectedSessionId(data.sessions[0].id);
      } else {
        setSelectedSessionId(null);
      }
    });
    
    // Handle errors
    socketToUse.on('error', (data) => {
      console.error('Socket error:', data);
      setError(data.message);
      setTimeout(() => setError(null), 3000); // Clear error after 3 seconds
    });
    
    // Clean up listeners on unmount
    return () => {
      socketToUse.off('init');
      socketToUse.off('sessions:update');
      socketToUse.off('race:started');
      socketToUse.off('race:session-ended');
      socketToUse.off('error');
    };
  }, [socket, selectedSessionId, sessions]);

  const getSocketInstance = () => {
    if (socket) return socket;
    try {
      return getSocket();
    } catch (err) {
      console.error('Error getting socket in event handler:', err);
      setError('Socket connection error. Please refresh the page.');
      return null;
    }
  };

  const handleAddSession = (e) => {
    e.preventDefault();
    if (!newSessionName.trim()) return;
    
    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:add', { name: newSessionName });
    setNewSessionName('');
  };

  const handleRemoveSession = (sessionId) => {
    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:remove', { sessionId });
  };

  const handleAddDriver = (e) => {
    e.preventDefault();
    if (!newDriverName.trim() || !selectedSessionId) return;

    if (selectedSession.drivers.length >= 8) {
      setError("Maximum of 8 drivers per session reached");
      setTimeout(() => setError(null), 3000);
      return;
    }
    
    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:add-driver', { 
      sessionId: selectedSessionId, 
      driverName: newDriverName
    });
    setNewDriverName('');
  };

  const handleRemoveDriver = (driverId) => {
    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:remove-driver', { 
      sessionId: selectedSessionId, 
      driverId 
    });
  };

  const handleEditDriver = (driverId, updates) => {
    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:edit-driver', { 
      sessionId: selectedSessionId, 
      driverId,
      ...updates
    });
    setEditingDriver(null);
  };

  const startEditing = (driver) => {
    setEditingDriver({
      ...driver,
      tempName: driver.name,
      tempCarNumber: driver.carNumber ? driver.carNumber.toString() : ''
    });
  };

  const handleAssignCar = (e) => {
    e.preventDefault();
    if (!assignCarNumber.trim() || !assignDriverId || !selectedSessionId) return;

    const socketToUse = getSocketInstance();
    if (!socketToUse) return;
    
    socketToUse.emit('sessions:edit-driver', { 
      sessionId: selectedSessionId, 
      driverId: assignDriverId,
      carNumber: parseInt(assignCarNumber, 10)
    });
    
    setAssignCarNumber('');
    setAssignDriverId('');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  return (
    <div className="front-desk">
      <h1>Front Desk</h1>
      
      {error && <div className="error-message">{error}</div>}
      
      <div className="dashboard">
        {currentSession && (
          <div className="current-race-panel" style={{ 
            gridColumn: '1 / -1',
            backgroundColor: '#e8f5e9',
            padding: '1.5rem',
            borderRadius: '8px',
            boxShadow: '0 0 10px rgba(0,0,0,0.1)',
            marginBottom: '20px',
            border: '1px solid #81c784'
          }}>
            <h2>Current Race in Progress</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3>{currentSession.name}</h3>
                <p>Drivers in this race: {currentSession.drivers.length}</p>
                <ul style={{ marginTop: '10px', listStyle: 'none' }}>
                  {currentSession.drivers.map(driver => (
                    <li key={driver.id}>
                      <span className="car-number" style={{ marginRight: '10px' }}>
                        {driver.carNumber ? `Car #${driver.carNumber}` : 'No car'}
                      </span>
                      <span>{driver.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontStyle: 'italic', color: '#388e3c' }}>
                  This race must be ended from Race Control before you can add these drivers to new sessions.
                </p>
              </div>
            </div>
          </div>
        )}
        
        <div className="sessions-panel">
          <h2>Race Sessions</h2>
          
          <form onSubmit={handleAddSession} className="add-session-form">
            <input
              type="text"
              value={newSessionName}
              onChange={(e) => setNewSessionName(e.target.value)}
              placeholder="New Session Name"
              required
            />
            <button type="submit">Add Session</button>
          </form>
          
          {sessions.length === 0 ? (
            <p>No upcoming race sessions.</p>
          ) : (
            <ul className="sessions-list">
              {sessions
                .filter(session => !currentSession || session.id !== currentSession.id)
                .map((session) => (
                <li 
                  key={session.id} 
                  className={selectedSessionId === session.id ? 'selected' : ''}
                  onClick={() => setSelectedSessionId(session.id)}
                >
                  <span>{session.name}</span>
                  <button 
                    className="remove-btn"
                    onClick={(e) => { 
                      e.stopPropagation();
                      handleRemoveSession(session.id);
                    }}
                  >
                    X
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        
        <div className="drivers-panel">
          <h2>Drivers</h2>
          
          {!selectedSession ? (
            <p>Select a session to manage drivers</p>
          ) : (
            <>
              <form onSubmit={handleAddDriver} className="add-driver-form">
                <input
                  type="text"
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                  placeholder="Driver Name"
                  required
                  disabled={selectedSession.drivers.length >= 8}
                />
                <button type="submit"
                disabled={selectedSession.drivers.length >= 8}
                >Add Driver</button>
                  {selectedSession.drivers.length >= 8 && (
                    <div className="limit-message">
                      Maximum drivers reached (8)
                    </div>
                  )}
              </form>

              <form onSubmit={handleAssignCar} className="assign-car-form">
                <select 
                  value={assignDriverId} 
                  onChange={(e) => setAssignDriverId(e.target.value)}
                  required
                >
                  <option value="">Select Driver</option>
                  {selectedSession.drivers.map(driver => (
                    <option key={driver.id} value={driver.id}>
                      {driver.name} {driver.carNumber ? `(Car #${driver.carNumber})` : '(No car assigned)'}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={assignCarNumber}
                  onChange={(e) => setAssignCarNumber(e.target.value)}
                  placeholder="Car Number"
                  min="1"
                  required
                />
                <button type="submit">Assign Car</button>
              </form>

              {selectedSession.drivers.length === 0 ? (
                <p>No drivers assigned to this session.</p>
              ) : (
                <table className="drivers-table">
                  <thead>
                    <tr>
                      <th>Driver Name</th>
                      <th>Car #</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSession.drivers.map((driver) => (
                      <tr key={driver.id}>
                        <td>
                          {editingDriver && editingDriver.id === driver.id ? (
                            <input
                              type="text"
                              value={editingDriver.tempName}
                              onChange={(e) => setEditingDriver({
                                ...editingDriver,
                                tempName: e.target.value
                              })}
                            />
                          ) : (
                            driver.name
                          )}
                        </td>
                        <td className="car-number">
                          {driver.carNumber ? `#${driver.carNumber}` : 'Not assigned'}
                        </td>
                        <td>
                          {editingDriver && editingDriver.id === driver.id ? (
                            <>
                              <button 
                                onClick={() => handleEditDriver(driver.id, { driverName: editingDriver.tempName })}
                              >
                                Save
                              </button>
                              <button 
                                onClick={() => setEditingDriver(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button 
                                className="edit-btn"
                                onClick={() => startEditing(driver)}
                              >
                                Edit
                              </button>
                              <button 
                                className="remove-btn"
                                onClick={() => handleRemoveDriver(driver.id)}
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default FrontDesk; 