import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import useRaceUpdates from '../hooks/useRaceUpdates';

console.log('API URL:', process.env.REACT_APP_API_URL);
console.log('Front Desk Key:', process.env.REACT_APP_FRONT_DESK_KEY);

const FrontDesk = () => {
  const [races, setRaces] = useState([]); // storing race data
  const [sessionName, setSessionName] = useState(''); // storing input for session name
  const [drivers, setDrivers] = useState(''); // storing input for drivers
  const { races: liveRaces, flagMode } = useRaceUpdates(); // getting races from hook + flag mode
  
  // Sync liveRaces with local races
  useEffect(() => {
    setRaces(liveRaces); // Update local races when liveRaces change
  }, [liveRaces]);
  
  // fetching race data when the component loads
  useEffect(() => {
    axios.get(process.env.REACT_APP_API_URL + '/front-desk', { //template literals - `${process.env.REACT_APP_API_URL}/front-desk`
        headers: {
          'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
        },
      })
      .then((response) => {
        setRaces(response.data.races); // saving race data to state
      })
      .catch((error) => {
        console.error('Error fetching race data:', error);
      });
  }, []);

  useEffect(() => {
    const socket = io(process.env.REACT_APP_API_URL);

    socket.on('raceAdded', (newRace) => {
      setRaces((prevRaces) => [...prevRaces, newRace]); // update state with new race
    });

    return () => socket.disconnect(); // Cleanup when the component unmounts
  }, []);

  // adding a new race
  const handleAddRace = () => {
    const driversArray = drivers.split(',').map(driver => driver.trim());
    const newRace = { sessionName, drivers: driversArray };

    axios.post(process.env.REACT_APP_API_URL + '/front-desk/add', newRace)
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
    axios.delete(process.env.REACT_APP_API_URL + `/front-desk/${id}`)
      .then(() => {
        setRaces(races.filter(race => race.id !== id)); // removing deleted race
      })
      .catch((error) => {
        console.error('Error deleting race:', error);
      });
  };

  return (
    <div>
      <h1>Front Desk - Race Management</h1>
      {/* <p>Current Flag Mode: {flagMode}</p> */}

      <h2>Upcoming Races</h2>
      <ul>
        {races.map((race) => (
          <li key={race.id}>
            {race.sessionName} ({race.drivers.join(', ')})
            <button onClick={() => handleDeleteRace(race.id)}>Delete</button>
          </li>
        ))}
      </ul>

      <h2>Add New Race</h2>
      <div>
        <input
          type="text"
          placeholder="Session Name"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)} // updating session name
        />
        <input
          type="text"
          placeholder="Drivers (comma-separated)"
          value={drivers}
          onChange={(e) => setDrivers(e.target.value)} // updating drivers
        />
        <button onClick={handleAddRace}>Add Race</button>
      </div>
    </div>
  );
};

export default FrontDesk;

