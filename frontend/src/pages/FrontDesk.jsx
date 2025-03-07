//frontend/src/pages/FrontDesk.jsx

import React, { useState } from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.mjs';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
import socket from '../config/socket.mjs';

const FrontDesk = () => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const { races, flagMode, currentRace, nextRace, addRace, deleteRace, editRace } = useRaceUpdates();
  const [sessionName, setSessionName] = useState('');
  const [drivers, setDrivers] = useState('');
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editDrivers, setEditDrivers] = useState('');
  const [assignments, setAssignments] = useState({});

  console.log("Stored Access Key from localStorage:", localStorage.getItem("accessKey"));
  console.log("Front Desk Key (state):", accessKey);

  if (!accessKey) {    
    console.warn("No stored access key. User might need to enter it.");
  }

  const handleSetAccessKey = (key) => {
    console.log("New Access Key Set:", key);
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
  };

  const handleAddRace = () => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }

    const driversArray = drivers.split(',').map(driver => driver.trim());
    if (sessionName.length > 25 || driversArray.some(driver => driver.length > 25)) {
      alert('Session name and driver names must be 25 characters or less.');
      return;
    }

    const newRace = { sessionName, drivers: driversArray.map(name => ({ name })) };
    addRace(newRace);
    setSessionName("");
    setDrivers("");
  };

  const handleDeleteRace = (id) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
    
    console.log("Emitting deleteRace event for ID:", id);
    deleteRace(id);
  };  

  const handleEditRace = (race) => {
    if (currentRace && race.id === currentRace.id) return;
    console.log("Editing race:", race);
    setEditingSessionId(race.id);
    setEditSessionName(race.sessionName);
    setEditDrivers(race.drivers.map(d => d.name).join(', '));
  };
  
  const handleSaveEdit = (id) => {
    const updatedData = {
      sessionName: editSessionName,
      drivers: editDrivers.split(',').map((d) => d.trim()),
    };
  
    if (updatedData.sessionName.length > 25) {
      alert('Session name must be 25 characters or less.');
      return;
    }
    for (let driver of updatedData.drivers) {
      if (driver.length > 25) {
        alert('Driver names must be 25 characters or less.');
        return;
      }
    }
  
    console.log("Sending editRace event:", id, updatedData);
    socket.emit("editRace", { id, updatedData });
  
    setEditingSessionId(null);
    setEditSessionName('');
    setEditDrivers('');
  };
  
  const handleCancelEdit = () => {
    console.log("Cancelling edit");
    setEditingSessionId(null);
  };  

  const handleAssignCars = (raceId) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }

    const assignmentsArray = Object.entries(assignments).map(([driver, car]) => ({
        driver,
        car,
    }));

    socket.emit("assignCars", { raceId, assignments: assignmentsArray, accessKey });

    setAssignments({});
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {!accessKey ? (
        <AccessKeyPrompt onAccessGranted={handleSetAccessKey} />
      ) : (
        <>
          <h1>Front Desk - Race Management</h1>
  
          <section style={{ marginBottom: '30px' }}>
            <h2>Upcoming Races</h2>
            {races.length === 0 ? (
              <p>No upcoming races available.</p>
            ) : (
              <ul>
                {races.map((race) => (
                  <li key={race.id} style={{ marginBottom: '10px', border: '1px solid #ccc', padding: '10px' }}>
                    {editingSessionId === race.id ? (
                      <div>
                        <input
                          type="text"
                          value={editSessionName}
                          onChange={(e) => setEditSessionName(e.target.value)}
                          placeholder="Session Name"
                        />
                        <input
                          type="text"
                          value={editDrivers}
                          onChange={(e) => setEditDrivers(e.target.value)}
                          placeholder="Drivers (comma-separated)"
                        />
                        <button onClick={() => handleSaveEdit(race.id)}>Save</button>
                        <button onClick={() => setEditingSessionId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <>
                        <strong>{race.sessionName}</strong>
                        <p>Drivers: {race.drivers.map(driver => driver.name).join(', ')}</p>
                        <button onClick={() => handleEditRace(race)}>Edit</button>
                        <button onClick={() => handleDeleteRace(race.id)}>Delete</button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>  
          <section style={{ marginBottom: '30px' }}>
            <h2>Add New Race</h2>
            <div>
              <input
                type="text"
                placeholder="Session Name"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                maxLength={25}
                style={{ marginRight: '10px' }}        
              />
              <input
                type="text"
                placeholder="Drivers (comma-separated)"
                value={drivers}
                onChange={(e) => setDrivers(e.target.value)}
                maxLength={25}
                style={{ marginRight: '10px' }}
              />
              <button onClick={handleAddRace}>Add Race</button>
            </div>
          </section>
  
          {nextRace && (
            <section style={{ border: '2px solid green', padding: '15px' }}>
              <h2>Next Race</h2>
              <p>Drivers and their assigned cars:</p>
              <ul>
                {race.drivers.map((driver, index) => (
                  <li key={index}>{driver.name ? driver.name : driver}</li>
                ))}
              </ul>
              {flagMode === 'Finish' && (
                <p style={{ color: 'blue' }}>
                  Race session finished. Please proceed to the paddock.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );  
};

export default FrontDesk;