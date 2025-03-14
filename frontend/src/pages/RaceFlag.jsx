// RaceFlag.jsx

import React, { useState, useEffect } from 'react';
//import '../index.css';

import socket from '../config/socket.js';

const RaceFlag = () => { 
  const [mode, setMode] = useState('Safe'); // current race mode
   
    useEffect(() => {
      socket.on("raceModeUpdate", (data) => {
        if (!data || !data.mode) {
            console.error("Invalid flag mode received:", data);
            return;
        }
    
        console.log("Race mode updated:", data.mode);
        setFlagMode(data.mode);
      });    
      
      return () => socket.off('raceModeUpdate'); // Component unmounted: unsubscribing from raceModeUpdate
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
  