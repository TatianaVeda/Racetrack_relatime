//frontend/src/pages/FrontDesk.jsx

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import useRaceUpdates from '../hooks/useRaceUpdates';
import AccessKeyPrompt from "../components/AccessKeyPrompt";
import socket from '../config/socket';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const FrontDesk = () => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const [drivers, setDrivers] = useState(''); // storing input for drivers
  const { races: liveRaces, flagMode, currentRace, nextRace } = useRaceUpdates(); // getting races from hook
  
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editDrivers, setEditDrivers] = useState(''); // Condition for car assignment: object, where key is driver's name, value is entered car
  const [assignments, setAssignments] = useState({});

  console.log("Stored Access Key from localStorage:", localStorage.getItem("accessKey"));
  console.log("Front Desk Key (state):", accessKey);
  console.log("API URL:", API_URL);

  if (accessKey) {
    console.log("Front Desk Key:", accessKey?.trim() || "Undefined key");
  } else {
    console.warn("Warning: Access key is undefined.");
  }
  
  // if (!accessKey) {
  //   return (
  //     <AccessKeyPrompt
  //       endpoint="front-desk"
  //       onAccessGranted={(key) => {
  //         setHasAccess(true);
  //         setAccessKey(key);
  //         localStorage.setItem("accessKey", key);
  //       }}
  //     />
  //   );
  // }
  
  useEffect(() => {
    if (!accessKey || accessKey.trim() === "") {
      console.warn("No access key found in localStorage. Skipping API call.");
      return;
    }

    console.log("Fetching race data with key:", accessKey);
  
    axios
      .get(`${API_URL}/front-desk`, {
        headers: {
          'Content-Type': 'application/json',
          'x-access-key': localStorage.getItem("accessKey") || "",
        },
      })
      .then((response) => {
        setRaces(response.data.races);
      })
      .catch((error) => {
        console.error('Error fetching race data:', error);
      });
  }, [accessKey]);
  
  // Sync liveRaces with local races
  useEffect(() => {
    setRaces(liveRaces); // Update local races when liveRaces change
  }, [liveRaces]);
  

  useEffect(() => {
    socket.on('raceAdded', (newRace) => {
      setRaces((prevRaces) => [...prevRaces, newRace]); // update state with new race
    });
    return () => socket.disconnect(); // Cleanup when the component unmounts
  }, []);

  const handleSetAccessKey = (key) => {
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
    console.log("New Access Key Set:", key);
  };

  // adding a new race
  const handleAddRace = () => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }

    const driversArray = drivers.split(',').map(driver => driver.trim());
    //length checking
    if (sessionName.length > 25) {
      alert('Session name must be 25 characters or less.');
      return;
    }
    for (let driver of driversArray) {
      if (driver.length > 25) {
        alert('Driver names must be 25 characters or less.');
        return;
      }
    }
    const newRace = { 
      sessionName, 
      drivers: driversArray.map(name => ({ name })) //convert str to obj to match what backend expects
    };    

    axios
      .post(`${API_URL}/front-desk/add`, newRace, {
          headers: {
            'Content-Type': 'application/json',
            'x-access-key': accessKey,
          },
        }
      )
      .then((response) => {
        setRaces([...races, response.data.newSession]); // adding new race to the list
        setSessionName(''); // clearing input fields
        setDrivers('');
      })
      .catch((error) => {
        console.error('Error adding race:', error);
      });
  };

  // deleting a race
  const handleDeleteRace = (id) => {
    axios
      .delete(`${API_URL}/front-desk/${id}`, {
        headers: {
           'x-access-key': accessKey 
          },
      })
      .then(() => {
        setRaces(races.filter(race => race.id !== id)); // removing deleted race
      })
      .catch((error) => {
        console.error('Error deleting race:', error);
      });
  };

   // Editing races (only for unactive sessions)
   const handleEditRace = (race) => {
    if (currentRace && race.id === currentRace.id) return; //edit forbidden if race activated
    setEditingSessionId(race.id);
    setEditSessionName(race.sessionName);
    setEditDrivers(race.drivers.join(', '));
  };

  // Safe editions by axios
  const handleSaveEdit = (id) => {
    const updatedData = {
      sessionName: editSessionName,
      drivers: editDrivers.split(',').map((d) => d.trim()),
    };
    // lenght checking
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
    axios
      .put(import.meta.env.VITE_API_URL + `/front-desk/${id}`, updatedData, {
        headers: {
          'x-access-key': accessKey.trim() || "",
          'Content-Type': 'application/json',
        },
      })
      .then((response) => {
        setRaces(
          races.map((race) =>
            race.id === id ? response.data.updatedSession : race
          )
        );
        setEditingSessionId(null);
      })
      .catch((error) => {
        console.error('Error updating race:', error);
      });
  };

  const handleCancelEdit = () => {
    setEditingSessionId(null);
  };

  // Assigning cars for drivers in specific race by axios
  const handleAssignCars = (raceId) => {
    const assignmentsArray = Object.entries(assignments).map(([driver, car]) => ({
      driver,
      car,
    }));
    const payload = { raceId, assignments: assignmentsArray };

    axios
    .put(import.meta.env.VITE_API_URL + '/front-desk/assign-cars', payload, {
        headers: {
          'Content-Type': 'application/json',
          'x-access-key': accessKey.trim(),
        },
      })
    .then((response) => {
        setRaces(
          races.map((race) =>
            race.id === raceId ? response.data.race : race
          )
        );
        setAssignments({});
      })
    .catch((error) => {
        console.error('Error assigning cars:', error);
    });
  };

  // Filtering kist of races: not to display active races (currentRace or nextRace)
  const upcomingRaces = races.filter((race) => {
    if (currentRace && race.id === currentRace.id) return false;
    if (nextRace && race.id === nextRace.id) return false;
    return true;
  });

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {!accessKey ? (
        <AccessKeyPrompt onAccessGranted={handleSetAccessKey} endpoint="front-desk" />
      ) : (
        <>
    <h1>Front Desk - Race Management</h1>
    {/* <p>Current Flag Mode: {flagMode}</p> */}

      <section style={{ marginBottom: '30px' }}>
      <h2>Upcoming Races</h2>
      {upcomingRaces.length === 0 ? (
          <p>No upcoming races available.</p>
        ) : (
      <ul>
        {upcomingRaces.map((race) => (/* races.map */
          <li key={race.id}
          style={{
            marginBottom: '10px',
            border: '1px solid #ccc',
            padding: '10px',
          }}
          >
              {editingSessionId === race.id ? (
                  <div>
                    <input
                      type="text"
                      value={editSessionName}
                      onChange={(e) => setEditSessionName(e.target.value)}
                      placeholder="Session Name"
                    />
                    <br />
                    <input
                      type="text"
                      value={editDrivers}
                      onChange={(e) => setEditDrivers(e.target.value)}
                      placeholder="Drivers (comma-separated)"
                    />
                    <br />
                    <button onClick={() => handleSaveEdit(race.id)}>Save</button>
                    <button onClick={handleCancelEdit}>Cancel</button>
                  </div>
                ) : (
                  <div> <strong>{race.sessionName}</strong>
                  <p>Drivers: {race.drivers.join(', ')}</p>
                  <button onClick={() => handleDeleteRace(race.id)}>
                    Delete
                  </button>
                  {(!currentRace || race.id !== currentRace.id) && (
                      <button onClick={() => handleEditRace(race)}>Edit</button>
                    )}
                    {/* Assigning cars to drivers */}
                    <div style={{ marginTop: '10px' }}>
                      <h4>Assign Cars</h4>
                      {race.drivers.map((driver, index) => (
                        <div key={index}>
                          <label>{driver}: </label>
                          <input
                            type="text"
                            placeholder="Enter car"
                            value={assignments[driver] || ''}
                            onChange={(e) =>
                              setAssignments((prev) => ({
                                ...prev,
                                [driver]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      ))}
                      <button onClick={() => handleAssignCars(race.id)}>
                        Assign Cars
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      
      {/* Adding new race section */}
       <section style={{ marginBottom: '30px' }}>
      <h2>Add New Race</h2>
      <div>
        <input
          type="text"
          placeholder="Session Name"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)} // updating session name
          maxLength={25}
          style={{ marginRight: '10px' }}        
        />
        <input
          type="text"
          placeholder="Drivers (comma-separated)"
          value={drivers}
          onChange={(e) => setDrivers(e.target.value)} // updating drivers
          maxLength={25}
          style={{ marginRight: '10px' }}
        />
        <button onClick={handleAddRace}>Add Race</button>
      </div>
    </section>
     {/* Display next race */}
     {nextRace && (
        <section style={{ border: '2px solid green', padding: '15px' }}>
          <h2>Next Race</h2>
          <p>Drivers and their assigned cars:</p>
          <ul>
            {nextRace.drivers.map((driver, index) => (
              <li key={index}>
                {driver}{' '}
                {nextRace.cars && nextRace.cars[driver]
                  ? `- ${nextRace.cars[driver]}`
                  : ''}
              </li>
            ))}
          </ul>
          {/* If race finished, displays message about proceed to the paddock */}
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

