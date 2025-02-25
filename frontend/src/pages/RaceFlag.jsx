// RaceFlag.jsx

import React, { useState, useEffect } from 'react';
//import { io } from 'socket.io-client';
//import '../index.css';
import socket from '../config/socket';
//const socket = io('http://localhost:3000');  Replace with your backend URL
//const socket = io(process.env.REACT_APP_API_URL);//connect to server
const RaceFlag = () => { 
  const [mode, setMode] = useState('Safe'); // current race mode
   
    useEffect(() => {
      // Listen for server updates
      socket.on('raceModeUpdated', (data) => { //'RaceControl', 'RaceStatus'
        console.log('Race mode updated:', data.mode);
        setMode(data.mode); //update mode     changeRaceMode 
      });
      return () => socket.off('raceModeUpdated'); // Component unmounted: unsubscribing from raceModeUpdate
    }, []); 
    
    
      //define flag color depending on mode
    const getFlagStyle = () => {
     switch (mode) {
      case 'Safe':
        return { backgroundColor: 'green' };
      case 'Hazard':
        return { backgroundColor: 'yellow' };
      case 'Danger':
        return { backgroundColor: 'red' };
      case 'Finish':
        return { backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/9/99/F1_chequered_flag.svg)', // link to the chequered flag
        backgroundSize: 'cover',
        };
      default:
        return {};
      }
    };

  return (
    <div style={{ ...getFlagStyle(), height: '100vh', width: '100vw' }}>
      {/* Full screen flag*/}
    </div>
  );
};
/*     return (
    <div>
        <button class="btn-fullscreen" id="btn-fullscreen">Fullscreen</button>
        <div class="flag-full" id='flag'></div>
        <script src="full-screen.js"></script>
        <script src="../controllers/race-control.js"></script>
    </div>
  ); };  */ 

export default RaceFlag;
  