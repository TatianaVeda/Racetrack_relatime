import React from 'react';
import { io } from 'socket.io-client';

const socket = io(process.env.REACT_APP_API_URL); //server connect

const RaceControl = () => {

    const changeRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode); //send new mode to the server 
    }; 
    
    return (
        <div>
            return <h1>Race Control</h1>;
            <p>Manage the race modes in real-time:</p>
            <button onClick={() => changeRaceMode('Safe')}>Safe</button>
            <button onClick={() => changeRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => changeRaceMode('Danger')}>Danger</button>
            <button onClick={() => changeRaceMode('Finish')}>Finish</button>
        </div>
      );
    };
  
export default RaceControl;
  