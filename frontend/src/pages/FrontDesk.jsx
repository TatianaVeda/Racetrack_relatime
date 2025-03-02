//FrontDesk.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
import axios from 'axios';
//import { io } from 'socket.io-client';
import useRaceUpdates from '../hooks/useRaceUpdates.js';


console.log('API URL:', process.env.REACT_APP_API_URL);
console.log('Front Desk Key:', process.env.REACT_APP_FRONT_DESK_KEY);

//const socket = io(process.env.REACT_APP_API_URL);

const FrontDesk = () => {
  const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const [drivers, setDrivers] = useState(''); // storing input for drivers
  //const { raceAdded, raceUpdated, raceDeleted, raceModeUpdate, currentRaceUpdated, nextRaceActivated } = useRaceUpdates(); // getting races from hook
  //const [editCarIndex, setEditCarIndex] = useState(null);
  const [currentRace, setCurrentRace] = useState(null);
  const [nextRace,  setNextRace] = useState(null);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editSessionName, setEditSessionName] = useState('');
  const [editCarNumber, setEditCarNumber] = useState("");  
  const [editDriver, setEditDriver] = useState(''); // Condition for car assignment: object, where key is entered car, value is driver's name
  const [assignments, setAssignments] = useState({});
    
  // fetching race data when the component loads
   useEffect(() => {
    axios
    .get(process.env.REACT_APP_API_URL + '/front-desk', { //template literals - `${process.env.REACT_APP_API_URL}/front-desk`
      headers: {
        'Content-Type': 'application/json',
        'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY  },
      })
      .then((response) => {
        setRaces(response.data.races || []); // saving race data to state
        // setRaces((prev) => [...prev, response.data.newSession]); // adding new race to the lis
      }) 
      .catch((error) => console.error('Error fetching races data:', error));
  }, []); 
  
  // Sync liveRaces with local races
 /*   useEffect(() => {
    setRaces(liveRaces); // Update local races when liveRaces change
  }, []);  */

   //sockets subscriptions, real-time races updating 
   useEffect(() => {    
    socket.on('raceAdded', (newRace) => {
    setRaces((prev) => [...prev, newRace]); // update state with new race
    });
    socket.on('raceUpdated', (updated) => {
      setRaces((prev) =>
        prev.map((race) => (race.id === updated.id ? updated : race))
      );
    });
    socket.on('raceDeleted', ({ id }) => {
      setRaces((prev) => prev.filter((race) => race.id !== id));
    });
    return () => {
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      };
    }, []);

  // adding a new race
  const handleAddRace = () => {
    //const driversArray = drivers.split(',').map(driver => driver.trim());
    //length checking
   /*  if (sessionName.length > 25) {
      alert('Session name must be 25 characters or less.');
      return;
    }
    for (let driver of driversArray) {
      if (driver.length > 25) {
        alert('Driver names must be 25 characters or less.');
        return;
      }
    }*/
   // const newRace = { sessionName, assignments: assigmentsArray([]) }; 
    axios
      .post(process.env.REACT_APP_API_URL + '/front-desk/add', { sessionName }, {
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          "Content-Type": "application/json",
         },
      })      
      .then((response)=> {//
        setSessionName('');
        setRaces((prev) => [...prev, response.data.newSession]); // adding new race to the list
        //setAssignments([]);
        //addRaceSession();
       })
      .catch((error) => console.error('Error adding race:', error));
  };

  // deleting a race
  const handleDeleteRace = (id) => {
     axios
     .delete(`${process.env.REACT_APP_API_URL}/front-desk/${id}`, {
        headers: 
        { 'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          "Content-Type": "application/json", },
        
      })  
      .then(() => {
         //setRaces(races.filter(race => race.id !== id)); 
         setRaces((prev) => prev.filter(race => race.id !== id)); // removing deleted race
      }) 
      .catch((error) => console.error('Error deleting race:', error));
      };  
  

   // Editing races (only for unactive sessions)
   const handleEditRace = (race) => {
    if (currentRace && race.id === currentRace.id) return; //edit forbidden if race activated
   setEditingSessionId(race.id);
   //setEditingRaceId(race.id);
    setEditSessionName(race.sessionName || '');      
  };

  // Safe editions by axios
  const handleSaveEdit = (id) => {
    //const updatedData = {
      //sessionName: editSessionName,
      //drivers: editDrivers.split(',').map((d) => d.trim()),
    //};
    // lenght checking
    if (sessionName.length > 25) {
      alert('Session name must be 25 characters or less.');
      return;
    }
   /*  for (let driver of updatedData.drivers) {
      if (driver.length > 25) {
        alert('Driver names must be 25 characters or less.');
        return;
      }
    } */
    axios
    .put(process.env.REACT_APP_API_URL + `/front-desk/${id}`, { sessionName: editSessionName }, {
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          'Content-Type': 'application/json', 
         },
      })
      .then((response) => {
        setRaces(
          races.map((race) =>
            race.id === id ? response.data.updatedSession : race
          )
        );        
      }) 
      .catch((error) => console.error('Error updating race:', error));
      setEditingRaceId(null);// setEditingSessionId(null)  // 
  };


   /* const handleCancelEdit = () => {
    setEditingSessionId(null);
    }; */
 
  // Assigning cars for drivers in specific race by axios
  const handleAssignCars = (raceId) => {
     const assignmentsArray = Object.entries(assignments).map(
      ([carNumber, driver]) => ({
        carNumber: parseInt(carNumber, 10),
        driver,
        })
      );

    const payload = { raceId, assignments: assignmentsArray };
    console.log('Sending to assign-cars:', JSON.stringify(payload, null, 2));
    axios
      .put(process.env.REACT_APP_API_URL + '/front-desk/assign-cars', payload, {
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          'Content-Type': 'application/json',         
        },
      })
      . then(() => { //response
       /*  setRaces(
          races.map((race) =>
            race.id === raceId ? response.data.race : race
          )
        ); */
        setAssignments([]);
        setEditCarNumber();
        setEditDriver();
      }) 
      .catch((error) => console.error('Error assigning cars:', error));
  };

  //stright socket option
/*   const handleEditCarClick = (raceId, carIndex, car) => {
    setEditCarIndex({ raceId, carIndex }); 
    setEditCarNumber(car.number);
    setEditCarDriver(car.driver);
  };
  const handleSaveCar = () => {
    if (!editCarIndex) return;
    const { raceId, carIndex } = editCarIndex;
    editCar(raceId, carIndex, parseInt(editCarNumber, 10), editCarDriver);

    setEditCarIndex(null);
    setEditCarNumber("");
    setEditCarDriver("");
  }; */

  // Filtering list of races: not to display active races (currentRace or nextRace)
  const upcomingRaces = races.filter((race) => {
    if (currentRace && race.id === currentRace.id) return false;
    if (nextRace && race.id === nextRace.id) return false;
    return true;
  });
 
  
  
    return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
    <h1>Front Desk - Race Management</h1>
    {/* <p>Current Flag Mode: {flagMode}</p> */}

      {/*<div style={{ marginBottom: '30px' }}>
      <h2>Upcoming Races</h2>
      {races.length === 0 ? (
          <p>No upcoming races available.
            )}</p>
          </div>
      
        ) : (
      <ul>
        {upcomingRaces.map((race) => (
          <li key={race.id}
          style={{
            marginBottom: '10px',
            border: '1px solid #ccc',
            padding: '10px',
          }}  <button onClick={createRace}>Add  Race</button>
          > */}
       <div style={{ marginBottom: '20px' }}>
                    <input
                      type="text"
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      placeholder="Session Name (optional)"
                      maxLength={25}
                    />
        <button onClick={handleAddRace} style={{ marginLeft: '10px' }}>
          Add New Race</button>
        </div>
      
        {/* List of sessions/races */}  
        <ul style={{ marginTop: "20px" }}>
            {races.map((race) => (
            <li key={race.id} /* race-${race.id} */
            style={{ border: "1px solid #ccc",
            marginBottom: "10px",
            padding: "10px", }}
            >
              {editingRaceId === race.id ? (
               <div>
                <input
                  type="text"
                  value={editSessionName}
                  maxLength={25}
                  onChange={(e) => setEditSessionName(e.target.value)}
                />
                <button onClick={() => handleSaveEdit(race.id)}>Save</button>
                <button onClick={() => setEditingRaceId(null)}>Cancel</button>
               </div>                
           ) : (            
              <div>
                <strong>Race #{race.id}</strong> — {race.sessionName} (status: {race.status}
                  <button onClick={() => handleDeleteRace(race.id)}>
                  Delete</button>
                {(!currentRace || race.id !== currentRace.id) && (
                    <button onClick={() => handleEditRace(race)}>
                   Edit</button>
                )}
              </div>
              )}

             {/* Show cars */}
            <ul>
               {race.cars?.map((car, index) => (
                <li key={index} style={{ marginTop: "5px" }}> {/* car-${index} */}
                Car #{car.number} — Driver: {car.driver || 'N/A'}
                
               </li>
               ))}
            </ul> 
           {/* Assigning carNumber to drivers */}
            <div style={{ marginTop: '10px' }}>
              <p>Assign Cars to Drivers (key=carNumber, value=driver):</p>
              {race.cars?.length < 8 && (
                <>
                  {Object.entries(assignments).map(([carNumber, driver]) => (
                    <li key={carNumber}>
                       Car {carNumber} → {driver}
                        </li>
                  ))}
                  {/* <label>{carNumber}: </label> */}
                      <input
      type="number"
      placeholder="Car Number"
      maxLength={25}
      value={editCarNumber}
      onChange={(e) => setEditCarNumber(e.target.value)}
      />
      <input
       type="text"
       placeholder="Driver Name"
       maxLength={25}
       value={editDriver}
       onChange={(e) => setEditDriver(e.target.value)}
      />
                     {/*  <input
                        type="text"
                        maxLength={25}
                        value={editCarNumber}
                        onChange={(e) =>
                          setAssignments((prev) => ({
                            ...prev,
                            [carNumber]: e.target.value,
                          }))
                        }
                      /> */}
                  
                </>
              )}
              <button
                onClick={() => {
                if (!editCarNumber || !editDriver) return;
                setAssignments((prev) => ({
                  ...prev,
                [editCarNumber]: editDriver,
                 }));
                 setEditCarNumber("");
                 setEditDriver("");
                  }}
                 >
         Add Car</button>
      <button onClick={() => handleAssignCars(race.id)}>
        Assign Cars
      </button>
                  {/*<button onClick={() => handleAssignCars(race.id)}>Assign Cars</button>
               <button onClick={() => assignCarsToDrivers(race.id)}>Assign Cars</button> */}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FrontDesk;
                         
                     { /*  <input type="text"
                              value={editCarDriver}
                              onChange={(e) => setEditCarDriver(e.target.value)}
                              placeholder="Driver Name"
                             //value={editDrivers}
                             //onChange={(e) => setEditDrivers(e.target.value)}
                              maxLength={25}
                              style={{ marginRight: "5px" }}
                            />
                      <br />
                  <div>     
                  <button onClick={() => handleSaveEdit(race)}>Save</button>
                  <button onClick={() => setEditingSessionId(null)}>Cancel</button>
                  </div>  
                   ) : (
                    <div>
                      <strong>Race #{race}</strong>— {race.sessionName}
                      <button style={{ marginLeft: "10px" }}onClick={() => handleDeleteRace(race.id)}>Delete Race</button>
                      <button onClick={() => handleEditRace(race.id)}>Edit Race</button>
                    </div>
                  )
                  <ul>
                    {race.cars?.map((car, index) => (
                    const isEditing = editCarIndex && editCarIndex.raceId === race.id && editCarIndex.carIndex === index;
                    //return (
                      <li key={index} style={{ marginTop: "5px" }}>
                        Car #{car.number} — Driver: {car.driver || 'N/A'}
                      </li>
                      ))}
                   </ul>
                                 
                   {race.cars?.length < 8 && (
                     <button onClick={() => handleAssignCars(race.id)}>Add Car</button>
                     )}
                 </div>

                     {isEditing ? (
                           <div>
                            <input
                              type="number"
                              value={editCarNumber}
                              onChange={(e) => setEditCarNumber(e.target.value)}
                              style={{ width: "60px", marginRight: "5px" }}
                            />
                            <input
                              type="text"
                              value={editCarDriver}
                              onChange={(e) => setEditCarDriver(e.target.value)}
                              placeholder="Driver Name"
                              style={{ marginRight: "5px" }}
                            />
                            <button onClick={handleSaveCar}>Save</button>
                            <button
                              onClick={() => {
                                setEditCarIndex(null);
                                setEditCarNumber("");
                                setEditCarDriver("");
                              }}
                              style={{ marginLeft: "5px" }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div>
                            Car #{car.number} — Driver: {car.driver || "N/A"}
                            <button
                              onClick={() => handleEditCarClick(race.id, index, car)}
                              style={{ marginLeft: "5px" }}>
                              Edit
                            </button>
                          </div>
                        )}

                        {race.cars?.length < 8 && (
                  <button onClick={() => addCarToRace(race.id)} style={{ marginTop: "10px" }}>
                    Add Car
                  </button>
                )}
              </div>
            </li>
          ))
        )}
      </ul>
   <section style={{ marginBottom: '30px' }}>
      <h2>Add New Race</h2>
      <div>
        <input
          type="text"
          placeholder="Session Name"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)} 
          maxLength={25} */  }
         