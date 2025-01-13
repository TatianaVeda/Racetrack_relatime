// Frontend/src/components/RaceList.js

import React from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates';

function RaceList() {
  const races = useRaceUpdates(); 

  return ( 
    <div>
      <h2>Race List</h2>
      {races.length === 0 ? (
        <p>No races available at the moment.</p> // display empty list
      ) : (
      <ul>
        {races.map(race => (
          <li key={race.id}>
            {race.sessionName} - Status: {race.status} 
          </li>
        ))}
      </ul>
      )}
    </div>
  );
}

export default RaceList;
