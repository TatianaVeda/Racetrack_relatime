//FrontDesk.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
//import axios from 'axios';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
import useRaceUpdates from '../hooks/useRaceUpdates.js';

//console.log('API URL:', process.env.REACT_APP_API_URL);
//console.log('Front Desk Key:', process.env.REACT_APP_FRONT_DESK_KEY);
const FrontDesk = () => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  //const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const {races, currentRace, nextRace } = useRaceUpdates(); // getting races from hook
  //const [editCarIndex, setEditCarIndex] = useState(null);
  //const [currentRace, setCurrentRace] = useState([]);
 // const [nextRace,  setNextRace] = useState(null);
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editCarNumber, setEditCarNumber] = useState('');  
  const [editDriver, setEditDriver] = useState(''); // Condition for car assignment: object, where key is entered car, value is driver's name
  const [assignments, setAssignments] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  console.log("Stored Access Key from localStorage:", localStorage.getItem("accessKey"));
  console.log("Front Desk Key (state):", accessKey);
  
   const handleSetAccessKey = (key) => {
    console.log("New Access Key Set:", key);
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
  };
 
    //sockets subscriptions, real-time races updating 
   /* useEffect(() => {
     if (!socket.connected) {
      socket.connect();
    }  
    console.log("Initial races value:", races);
    //socket.emit("requestRaces");

   socket.on("initialRaceData", (data) => {
      console.log("Received initial race data:", data);
      setRaces(data.races || []);
      setCurrentRace(data.currentRace || null);
      setNextRace(data.nextRace || null);
    }); */
    /*  socket.on('raceAdded', (newSession) => {
     setRaces(prev => [...prev, newSession]); // update state with new race
     console.log("Race added:", newSession);  
    }); 
    
      socket.on('raceUpdated', updated => {
        if (!updated || !updated.id) return;
        console.log("Race updated:", updated);
        setRaces(prev =>
           prev.map(r => r.id === updated.id ? updated : r));
           console.log("Race updated:", updated);
      });
      
      socket.on('raceDeleted', ({ id }) => {
        setRaces((prev) => prev.filter((race) => race.id !== id));
        console.log("Race deleted, id:", id);
      });*/
    /*   socket.on("currentRaceUpdated", (race) => {
        setCurrentRace(race);
        console.log("currentRaceUpdated:", race);
      });

      socket.on('currentRaceUpdated', (race) => {
      race((prev) => [...prev, race]); // update state with new race
      //currentRace((prev) => [...prev, race]);  
     });    
          
      socket.on("nextRaceActivated", (race) => {
        nextRace(race);
        console.log("nextRaceActivated:", race);
      });
    
    return () => {
      socket.off("initialRaceData");
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      //socket.off("currentRaceUpdated");
      //socket.off("nextRaceActivated");
      socket.disconnect();
      };
    }, []);*/
  

  // adding a new race
  const handleAddRace = () => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
    const newRace = { sessionName, cars: []};
    console.log("Emitting addRace event with:", newRace);
    socket.emit("addRace", newRace);
    setSessionName('');
   };
   
  // deleting a race
  const handleDeleteRace = (id) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }    
    console.log("Emitting deleteRace event for ID:", id);
    socket.emit("deleteRace", { id });
    
    }; 

   // Editing races (only for unactive sessions)
   const handleEditRace = (race) => {
    if (currentRace && race.id === currentRace.id) {
      alert("Cannot edit an active race.");
      return; //edit forbidden if race activated
    }
    setEditingRaceId(race.id);
    setEditSessionName(race.sessionName || '');      
  };

  // Safe editions by axios
  const handleSaveEdit = (id) => {
    //const updated = res.data.race;
    const updatedData = {
      sessionName: editSessionName,
      //races: prev.map((race) => (race.id === updated.id ? updated : race))
      //races:((prev) => prev.filter(race => race.id !== id)), //drivers: editDrivers.split(',').map((d) => d.trim()),
    };
    console.log("Sending editRace event:", id, updatedData);
    socket.emit("editRace", { id, updatedData });
     // Condition for car assignment: object, where key is entered car, value is driver's name
    setEditSessionName('');
    setEditingRaceId(null);
    };
  // Assigning cars for drivers in specific race by axios
  const handleAssignCars = (raceId) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
      }
    
    const race = races.find((r) => r.id === raceId);
      if (!race) {
        alert("Race not found.");
        return;
      }
    const mappedAssignments = Object.entries(assignments).map(
      ([carNumber, driver]) => ({
        carNumber: parseInt(carNumber, 10),
        driver,
        }));
         
        const duplicateDriver = mappedAssignments.find(({ driver }) =>
          race.cars.some((car) => car.driver === driver)
        );      
        if (duplicateDriver) {
          alert(`Driver ${duplicateDriver.driver} is already assigned to another car in this race.`);
          return;
        }
            
      console.log("Sending assignCars event for raceId:", raceId, assignments);
      socket.emit("assignCars", { raceId, assignments: mappedAssignments }); 
      setEditCarNumber('');
      setEditDriver(''); 
      setAssignments({});
      setEditingRaceId(null);
      setErrorMessage('');
    };
  // Filtering list of races: not to display active races (currentRace or nextRace)
  const upcomingRaces = races.filter((race) => {
    if (race.status === "active" || race.status === "completed") return false;
    if (currentRace && race.id === currentRace.id) return false;
    if (nextRace && race.id === nextRace.id) return false;
    return true;
  });  
  //console.log("Current races value:", races);
  {/* 
      { !accessKey ? (
        <AccessKeyPrompt onAccessGranted={handleSetAccessKey} />
      ) : (
           <>
             */}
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
                {upcomingRaces.length === 0 ? (
                  <p>No upcoming races available.</p>
                ) : (
                  <ul>
                    {upcomingRaces.map((race) => (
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
                            <strong>Race #{race.id}</strong>{' '}— {race.sessionName} (status: {race.status})
                            <button onClick={() => handleDeleteRace(race.id)}>Delete</button>
                            {(!currentRace || race.id !== currentRace.id) && (
                              <button onClick={() => handleEditRace(race)}>Edit</button>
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
                                maxLength={10}
                                value={editCarNumber}
                                onChange={(e) => {
                                   const val = parseInt(e.target.value, 10);
                                     if (val < 1) {
                                        // ignore
                                     return;
                                    }
                                    setEditCarNumber(e.target.value);
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Driver Name"
                                maxLength={20}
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

                          {errorMessage && <p style={{ color: 'red', marginTop: '10px' }}>{errorMessage}</p>}
                            {race.cars?.length < 8 ? (
                              <button onClick={() => handleAssignCars(race.id)}>
                                Assign Cars
                              </button>
                            ) : (
                              <p>Max 8 cars reached.</p>
                            )}
                          </>
                        ) : (
                          // If no editingRaceId, fields are hidden or disabled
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
          }          
          export default FrontDesk;

