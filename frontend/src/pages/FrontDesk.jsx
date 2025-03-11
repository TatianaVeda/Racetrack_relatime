//FrontDesk.jsx
import socket from '../config/socket.js';
import React, { useState, useEffect } from 'react';
//import axios from 'axios';
import AccessKeyPrompt from '../components/AccessKeyPrompt.jsx';
//import useRaceUpdates from '../hooks/useRaceUpdates.js';


//console.log('API URL:', process.env.REACT_APP_API_URL);
//console.log('Front Desk Key:', process.env.REACT_APP_FRONT_DESK_KEY);
const FrontDesk = () => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  //const [drivers, setDrivers] = useState(''); // storing input for drivers
  //const {races, flagMode, currentRace, nextRace, addRace, deleteRace, editRace, raceModeUpdate, currentRaceUpdated, nextRaceActivated } = useRaceUpdates(); // getting races from hook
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
  
  if (!accessKey) {    
    console.warn("No stored access key. User might need to enter it.");
  }

  const handleSetAccessKey = (key) => {
    console.log("New Access Key Set:", key);
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
  };

  
    //sockets subscriptions, real-time races updating 
   useEffect(() => {
   /*  if (!socket.connected) {
      socket.connect();
    }  */
    console.log("Initial races value:", races);

    socket.on("initialRaceData", (data) => {
      console.log("Received initial race data:", data);
      setRaces(data.races || []);
    });
    socket.on('raceAdded', (newSession) => {
     setRaces(prev => [...prev, newSession]); // update state with new race
     console.log("Race added:", newSession);  
    });
    
      socket.on('raceUpdated', updated => {
        setRaces(prev =>
           prev.map(r => r.id === updated.id ? updated : r));
           console.log("Race updated:", updated);
      });
      
      socket.on('raceDeleted', ({ id }) => {
        races((prev) => prev.filter((race) => race.id !== id));
        console.log("Race deleted, id:", id);
      });
    
    return () => {
      socket.off("initialRaceData");
      socket.off('raceAdded');
      socket.off('raceUpdated');
      socket.off('raceDeleted');
      socket.disconnect();
      };
    }, []);

  // fetching race data when the component loads
   /*useEffect(() => {
    axios
    .get(process.env.REACT_APP_API_URL + '/front-desk', { //template literals - `${process.env.REACT_APP_API_URL}/front-desk`
      headers: {
        'Content-Type': 'application/json',
        'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY  },
      })
      .then((res) => { //
        //setRaces(res.data.races || []); // saving race data to state
        setRaces((prev) => [...prev, res.data.newSession]); // adding new race to the lis
      }) 
      .catch((error) => console.error('Error fetching races data:', error));
    }, []);  
  
  // Sync liveRaces with local races
    useEffect(() => {
    setRaces(liveRaces); // Update local races when liveRaces change
   */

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
   // setRaces((prev) => prev.filter(race => race.id !== id))
    //setDrivers("");
    //setRaces(prev => [...prev, race]);
    //setRaces((prev) => [...prev, response.data.newRace]); // adding new race to the list
    //setRaces(res.data.races || []); // saving race data to state
    //setRaces((prev) => [...prev, res.data.newSession]);
  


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
    }
   // const newRace = { sessionName, assignments: assigmentsArray([]) }; 
    axios
      .post(process.env.REACT_APP_API_URL + '/front-desk/add', { sessionName }, {
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          "Content-Type": "application/json",
         },
      })      
      .then(()=> {//response
        setSessionName('');
        //setRaces(prev => [...prev, race]);
        //setRaces((prev) => [...prev, response.data.newRace]); // adding new race to the list
         })
      .catch((error) => console.error('Error adding race:', error));
  };*/

  // deleting a race
  const handleDeleteRace = (id) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
    }
    
    console.log("Emitting deleteRace event for ID:", id);
    deleteRace(id);
     /* axios
     .delete(`${process.env.REACT_APP_API_URL}/front-desk/${id}`, {
        headers: 
        { 'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          "Content-Type": "application/json", },
        
      })  
      .then(() => {
         //setRaces(races.filter(race => race.id !== id)); 
         //setRaces((prev) => prev.filter(race => race.id !== id)); // removing deleted race
      }) 
      .catch((error) => console.error('Error deleting race:', error));
     */
    }; 

   // Editing races (only for unactive sessions)
   const handleEditRace = (race) => {
    if (currentRace && race.id === currentRace.id) return; //edit forbidden if race activated
    console.log("Editing race:", race);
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
    setEditCarNumber('');  
    setAssignments({}); // Condition for car assignment: object, where key is entered car, value is driver's name
    setEditSessionName('');
    setEditDriver('');
    setEditingRaceId(null);
  
      /* if (sessionName.length > 25) {
      alert('Session name must be 25 characters or less.');
      return;
    } 
    axios
    .put(process.env.REACT_APP_API_URL + `/front-desk/${id}`, { sessionName: editSessionName }, {
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          'Content-Type': 'application/json', 
         },
      })
      .then(() => {//response
          // const updated = res.data.race;
          // setRaces(prev.map((race) => (race.id === updated.id ? updated : race))
        })  
      .catch((error) => console.error('Error updating race:', error));
     *///
    };
   /*  const handleCancelEdit = () => {
      console.log("Cancelling edit");
      setEditingRaceId(null);
    };  */

  
  // Assigning cars for drivers in specific race by axios
  const handleAssignCars = (raceId) => {
    if (!accessKey) {
      alert("Access denied: No key provided.");
      return;
      }
     const assignmentsArray = Object.entries(assignments).map(
      ([carNumber, driver]) => ({
        carNumber: parseInt(carNumber, 10),
        driver,
        })
      );
      socket.emit("assignCars", { raceId, assignments: assignmentsArray, accessKey }); 
      setAssignments({});
      setEditCarNumber('');
      setEditDriver('');
    };
/*    const payload = { raceId, assignments: assignmentsArray };
   console.log('Sending to assign-cars:', JSON.stringify(payload, null, 2));
    axios
      .put(process.env.REACT_APP_API_URL + '/front-desk/assign-cars', payload, { //
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
          'Content-Type': 'application/json',         
        },
      })
      .then(res => { */
        /* const updated = res.data.race;
         setRaces(prev => prev.map
          (r => r.id === raceId ? updated : r ));  */
       
     /*  }) 
      .catch(err => console.error('Error assigning cars:', err)); */
   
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
  //console.log("Current races value:", races);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {!accessKey ? (
        <AccessKeyPrompt onAccessGranted={handleSetAccessKey} />
      ) : (
        <>
        <h1>Front Desk - Race Management</h1>
         {/* <p>Current Flag Mode: {flagMode}</p> */}

         {/*  <div style={{ marginBottom: '30px' }}>
          <h2>Upcoming Races</h2>
          {races.length === 0 ? (
          <p>No upcoming races available.
          </p>
        ) : (
         <ul>
          {upcomingRaces.map((race) => (
          <li key={race.id}
          style={{
            marginBottom: '10px',
            border: '1px solid #ccc',
            padding: '10px',
            marginTop: "20px"
          }}>
            <button onClick={handleEditRace}>Add  Race</button> */}
           
            <div style={{ marginBottom: '20px' }}>
                    <input
                      type="text"
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      placeholder="Session Name (optional)"
                      maxLength={25}
                    /> 
               <button onClick={handleEditRace} style={{ marginLeft: '10px' }}>
                 Add New Race</button>
            </div>
            
        {/* List of sessions/races */}
        <ul style={{ marginTop: "20px" }}>  
           {races.map((race) => (
          <li key={race.id} 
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
                  placeholder="Session Name (optional)"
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
            <p>Assign Cars to Drivers (key=carNumber, value=driver):</p>
              {race.cars?.length < 8 && (
                <>
                  {Object.entries(assignments).map(([carNumber, driver]) => (
                    <li key={carNumber} style={{ marginTop: '10px' }}>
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
          </li>
        ))}
       </ul> 
     </>
    )}  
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
         