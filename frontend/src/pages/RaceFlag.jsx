// RaceFlag.jsx
import socket from '../config/socket.js';
import React from 'react';
import useRaceUpdates from '../hooks/useRaceUpdates.js';
//import '../index.css'

//const [mode, setMode] = useState('Safe'); // current race mode
//define flag color depending on mode
    //const getFlagStyle = () => {
  function getFlagStyle(mode) { 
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
    }
//const RaceFlag = () => {
  export default function RaceFlag() {
   const { flagMode } = useRaceUpdates();
   const style = getFlagStyle(flagMode); 
    /* useEffect(() => {
      // Listen for server updates
      socket.on('raceModeUpdate', (data) => { //'RaceControl', 'RaceStatus'
        console.log('Race mode updated:', data.mode);
        flagMode(data.mode);  //changeRaceMode (mode); //update mode  setMode  setMode  
      });
      return () => socket.off('raceModeUpdate'); // Component unmounted: unsubscribing from raceModeUpdate
    }, []);   */   
      
  return (
    <div style={{ ...style, height: '100vh', width: '100vw' }}>
      {/* Full screen flag*/}
    </div>
  );
};

//export default RaceFlag;
  