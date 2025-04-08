// frontend/src/components/RaceList.js

import React from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';

function RaceList() {
  const races = useRaceUpdates();  // using the custom hook

  return ( 
    <div>
      <h2>Race List</h2>
      <ul>
        {races.map(race => (
          <li key={race.id}>
            {race.sessionName} - Status: {race.status}
            {`Car #${car.number} - ${car.driver}`} 
          </li>
        ))}
      </ul>
    </div>
  );
}

export default RaceList;
