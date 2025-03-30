//frontend/src/pages/FrontDesk.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';

import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
import './FrontDesk.css';

const FrontDesk = () => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  //const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const {races, currentRace, nextRace } = useRaceUpdates(); // getting races from hook
  //const [editCarIndex, setEditCarIndex] = useState(null);
  //const [currentRace, setCurrentRace] = useState(null);
  //const [nextRace,  setNextRace] = useState(null);
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editCarNumber, setEditCarNumber] = useState('');  
  const [editDriver, setEditDriver] = useState(''); // Condition for car assignment: object, where key is entered car, value is driver's name
  const [assignments, setAssignments] = useState({});
  
  console.log("Stored Access Key from localStorage:", localStorage.getItem("accessKey"));
  console.log("Front Desk Key (state):", accessKey);
  
  // const handleSetAccessKey = (key) => {
  //   console.log("New Access Key Set:", key);
  //   localStorage.setItem("accessKey", key);
  //   setAccessKey(key);
  // };
 
    //sockets subscriptions, real-time races updating 
  // useEffect(() => {
    // socket.emit("requestRaces");
    // if (!socket.connected) {
    //   socket.connect();
    // }  
    // console.log("Initial races value:", races);

  // socket.on("initialRaceData", (data) => {
  //   console.log('Received initial race data:', data);
  // });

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

      socket.on('currentRaceUpdated', (currentRace) => {
      race((prev) => [...prev, race]); // update state with new race
       });    
          
      socket.on("nextRaceActivated", (race) => {
        setNextRace(race);
        console.log("nextRaceActivated:", race);
      });*/
    
  // return () => {
  //     socket.off("initialRaceData");
  //     socket.off('raceAdded');
  //     //socket.off('raceUpdated');
  //     socket.off('raceDeleted');
  //     //socket.off("currentRaceUpdated");
  //     //socket.off("nextRaceActivated");
  //     socket.disconnect();
  //     };
  // }, []);

  // adding a new race
  const handleAddRace = () => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
    const newRace = {
      sessionName,
      cars: [],
      status: 'pending'
    };
    console.log("Adding new race:", newRace);
    socket.emit("addRace", newRace);
    setSessionName('');
  };
   
  const handleDeleteRace = (id) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
    if (window.confirm('Are you sure you want to delete this race?')) {
      console.log("Deleting race:", id);
      socket.emit("deleteRace", { id });
    }
  }; 

  const handleEditRace = (race) => {
    if (race.status === 'started') {
      alert("Cannot edit an active race.");
      return;
    }
    
    setEditingRaceId(race.id);
    setEditSessionName(race.sessionName);
    
    const initialAssignments = {};
    if (race.cars && race.cars.length > 0) {
      race.cars.forEach(car => {
        initialAssignments[car.number] = car.driver || '';
      });
    }
    
    console.log("Editing race with cars:", race.cars);
    console.log("Initial assignments:", initialAssignments);
    setAssignments(initialAssignments);
  };

  // Generate a random car number between 1-99 that's not already in use
const generateRandomCarNumber = () => {
  const existingNumbers = Object.keys(assignments).map(n => parseInt(n, 10));
  let newNumber;
  
  do {
    newNumber = Math.floor(Math.random() * 99) + 1; // Random number between 1-99
  } while (existingNumbers.includes(newNumber));
  
  return newNumber;
};

// Update handleAddCar to use random numbers
const handleAddCar = () => {
  if (Object.keys(assignments).length >= 8) {
    alert("Maximum 8 cars allowed per race");
    return;
  }
  
  const newCarNumber = generateRandomCarNumber();
  setAssignments(prev => ({
    ...prev,
    [newCarNumber]: ''
  }));
};
  
  const handleAssignCars = (raceId) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
  
    if (!editSessionName.trim()) {
      alert("Race session name is required");
      return;
    }
  
    // Format car assignments
    const validAssignments = Object.entries(assignments)
      .filter(([_, driver]) => driver.trim() !== '')
      .map(([carNumber, driver]) => ({
        number: parseInt(carNumber, 10),
        driver: driver.trim()
      }));
  
    // Validate unique driver names
    const driverNames = validAssignments.map(car => car.driver);
    const uniqueNames = new Set(driverNames);
    if (uniqueNames.size !== driverNames.length) {
      alert("Each driver must have a unique name");
      return;
    }
  
    console.log("Saving race update:", {
      raceId,
      sessionName: editSessionName,
      cars: validAssignments
    });
  
    // Send update to server
    socket.emit("editRace", {
      raceId,
      sessionName: editSessionName,
      cars: validAssignments
    });
  
    // Reset form state
    setEditingRaceId(null);
    setEditSessionName('');
    setAssignments({});
  }; 

  const handleDriverAssignment = (carNumber, driverName) => {
    setAssignments(prev => ({
      ...prev,
      [carNumber]: driverName
    }));
  };
  
  const pendingRaces = races?.filter(race => race.status === 'pending') || [];

  useEffect(() => {
    console.log("All races:", races);
    console.log("Filtered pending races:", pendingRaces);
  }, [races, pendingRaces]);

  return (
    <div className="front-desk-container">
      <header>
        <h1>Race Management</h1>
      </header>
  
      <section className="race-list">
        <h2>Upcoming Races</h2>
        {races?.length === 0 ? (
          <div className="no-races">
            <p>No races available</p>
          </div>
        ) : (
          pendingRaces.map(race => (
            <div key={race.id} className="race-card">
              <div className="race-header">
                <h3>
                  Race #{race.id} — {race.sessionName}
                  <span className="race-status">({race.status})</span>
                </h3>
                <div className="race-actions">
                  <button 
                    onClick={() => handleDeleteRace(race.id)}
                    className="delete-btn"
                  >
                    Delete
                  </button>
                  <button 
                    onClick={() => handleEditRace(race)}
                    className="edit-btn"
                  >
                    Edit
                  </button>
                </div>
              </div>
              
              <div className="cars-list">
                {race.cars?.map((car, index) => (
                  <div key={index} className="car-entry">
                    <span className="car-number">Car #{car.number}</span>
                    <span className="driver-name">
                      {car.driver ? `— Driver: ${car.driver}` : '— No driver assigned'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>
  
      <section className="add-race">
        <h2>Add New Race</h2>
        <div className="add-race-form">
          <input
            type="text"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            placeholder="Enter race session name"
            className="session-input"
          />
          <button 
            onClick={handleAddRace}
            disabled={!sessionName.trim()}
            className="add-btn"
          >
            Add Race
          </button>
        </div>
      </section>
      {editingRaceId && (
  <div className="edit-modal">
    <div className="edit-modal-content">
      <h3>Edit Race</h3>
      <input
        type="text"
        value={editSessionName}
        onChange={(e) => setEditSessionName(e.target.value)}
        placeholder="Race session name"
        className="session-input"
        required
      />
      <div className="car-assignments">
        <h4>Car Assignments</h4>
        {/* Show existing cars in numeric order */}
        {Object.entries(assignments)
          .sort(([a], [b]) => parseInt(a) - parseInt(b))
          .map(([carNumber, driver]) => (
            <div key={carNumber} className="car-assignment">
              <span>Car #{carNumber}</span>
              <input
                type="text"
                value={driver}
                onChange={(e) => handleDriverAssignment(parseInt(carNumber), e.target.value)}
                placeholder="Driver name"
                className="driver-input"
              />
              <button 
                className="remove-car-btn"
                onClick={() => {
                  const newAssignments = {...assignments};
                  delete newAssignments[carNumber];
                  setAssignments(newAssignments);
                }}
              >
                Remove
              </button>
            </div>
          ))
        }
        
        {Object.keys(assignments).length < 8 && (
          <button 
            onClick={handleAddCar}
            className="add-car-btn"
          >
            Add Car
          </button>
        )}
      </div>
      <div className="modal-actions">
        <button 
          onClick={() => handleAssignCars(editingRaceId)}
          className="save-btn"
          disabled={!editSessionName.trim()}
        >
          Save Changes
        </button>
        <button 
          onClick={() => {
            setEditingRaceId(null);
            setEditSessionName('');
            setAssignments({});
          }}
          className="cancel-btn"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
};

export default FrontDesk;