import React, { useState, useEffect } from 'react';
import socket from '../config/socket.js';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import { 
  addRaceSession, 
  deleteRaceSession, 
  editRaceSession, 
  assignCarsToRace 
} from '../utils/raceSessionUtils.js';

const FrontDesk = () => {
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const {races, currentRace, nextRace, refreshRaces } = useRaceUpdates(); // getting races from hook
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editCarNumber, setEditCarNumber] = useState('');  
  const [editDriver, setEditDriver] = useState(''); // Condition for car assignment: object, where key is entered car, value is driver's name
  const [assignments, setAssignments] = useState({});

  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }  
    return () => {
      socket.disconnect();
    };
  }, []);

  const handleAddRace = () => {
    if (!sessionName.trim()) {
      console.warn("Adding race with empty session name");
    }
    const newRace = { 
      sessionName: sessionName.trim() || `Race ${new Date().toLocaleTimeString()}`, 
      cars: []
    };
    addRaceSession(newRace);
    setSessionName('');
  };

  const handleDeleteRace = (id) => {
    deleteRaceSession(id);
  }; 

  const handleEditRace = (race) => {
    if (race.status === 'active' || race.status === 'completed') {
      alert("Cannot edit an active or completed race.");
      return; // edit forbidden if race is active or completed
    }
    setEditingRaceId(race.id);
    setEditSessionName(race.sessionName || '');      
  };

  const handleSaveEdit = (id) => {
    const updatedData = {
      sessionName: editSessionName,
    };
    editRaceSession(id, updatedData);
    setEditSessionName('');
    setEditingRaceId(null);
  };

  const handleAssignCars = (raceId) => {
    const mappedAssignments = Object.entries(assignments).map(
      ([carNumber, driver]) => ({
        carNumber: parseInt(carNumber, 10),
        driver,
      })
    );
    assignCarsToRace(raceId, mappedAssignments);
    setEditCarNumber('');
    setEditDriver(''); 
    setAssignments({});
    setEditingRaceId(null);
  };

  const displayableRaces = races.filter((race) => {
    if (!race.status || race.status === 'pending') return true;
    if (race.status === 'active') return true;
    if (race.status === 'completed') return false;
    return true;
  });  

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Front Desk - Race Management</h1>
      {/* Add New Race */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          placeholder="Session Name (optional)"
          maxLength={25}
        />
        <button onClick={handleAddRace} style={{ marginLeft: '10px' }}>
          Add New Race
        </button>
      </div>
      <h2>Upcoming Races</h2>
      {displayableRaces.length === 0 ? (
        <p>No upcoming races available.</p>
      ) : (
        <ul>
          {displayableRaces.map((race) => (
            <li
              key={race.id}
              style={{
                marginBottom: '10px',
                border: '1px solid #ccc',
                padding: '10px',
                marginTop: '20px',
              }}
            >
              {/* editing race sessionName */}
              {editingRaceId === race.id ? (
                <>
                  <input
                    type="text"
                    value={editSessionName}
                    maxLength={25}
                    placeholder="Session Name"
                    onChange={(e) => setEditSessionName(e.target.value)}
                  />
                  <button onClick={() => handleSaveEdit(race.id)}>Save</button>
                  <button
                    onClick={() => {
                      setEditingRaceId(null);
                      setEditSessionName('');
                    }}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <strong>Race #{race.id}</strong>{' '}— {race.sessionName}{' '}
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    backgroundColor: race.status === 'active' ? '#ffcc00' : 
                                    race.status === 'completed' ? '#aaaaaa' : '#88ff88',
                    color: race.status === 'active' ? '#333' : 
                           race.status === 'completed' ? '#555' : '#006600'
                  }}>
                    {race.status || 'pending'}
                  </span>
                  {race.status !== 'active' && race.status !== 'completed' && (
                    <button onClick={() => handleDeleteRace(race.id)} style={{ marginLeft: '10px' }}>Delete</button>
                  )}
                  {race.status !== 'active' && race.status !== 'completed' && (
                    <button onClick={() => handleEditRace(race)} style={{ marginLeft: '5px' }}>Edit</button>
                  )}
                  {(race.status === 'active' || race.status === 'completed') && (
                    <span style={{ marginLeft: '10px', color: '#888', fontStyle: 'italic' }}>
                      {race.status === 'active' ? '(Race in progress)' : '(Race completed)'}
                    </span>
                  )}
                </>
              )}
              {/*list of assigned cars */}
              <ul style={{ marginTop: '10px' }}>
                {race.cars?.map((car, index) => (
                  <li key={index}>
                    Car #{car.number} — Driver: {car.driver || 'N/A'}
                  </li>
                ))}
              </ul>
              {/* Sow pending assignments, but only if editingRaceId === race.id */}
              {editingRaceId === race.id && (
                <>
                  <p>Pending Assignments (not yet saved):</p>
                  <ul>
                    {Object.entries(assignments).map(([carNum, drv]) => (
                      <li key={carNum}>
                        Car {carNum} → {drv}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {/* place for adding car/driver */}
              {editingRaceId === race.id ? (
                <>
                  <div style={{ marginTop: '10px' }}>
                    <input
                      type="number"
                      min="0"
                      placeholder="Car Number"
                      maxLength={25}
                      value={editCarNumber}
                      onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                           if (val < 0) {
                           return;
                          }
                          setEditCarNumber(e.target.value);
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Driver Name"
                      maxLength={25}
                      value={editDriver}
                      onChange={(e) => setEditDriver(e.target.value)}
                    />
                    <button
                      onClick={() => {
                        if (!editCarNumber || !editDriver) return;
                        setAssignments((prev) => ({
                          ...prev,
                          [editCarNumber]: editDriver,
                        }));
                        console.log("Add Car to race", race.id, editCarNumber, "->", editDriver);
                        setEditCarNumber('');
                        setEditDriver('');
                      }}
                    >
                      Add Car
                    </button>
                  </div>
                  {race.cars?.length < 8 ? (
                    <button onClick={() => handleAssignCars(race.id)}>
                      Assign Cars
                    </button>
                  ) : (
                    <p>Max 8 cars reached.</p>
                  )}
                </>
              ) : (
                <div style={{ marginTop: '10px' }}>
                  <p style={{ color: '#888' }}>
                    (Click "Edit" to add cars)
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};          
export default FrontDesk;
