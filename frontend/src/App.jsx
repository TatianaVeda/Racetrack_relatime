//frontend/src/App.jsx

import React from "react";
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import FrontDesk from './pages/FrontDesk.jsx';
import RaceControl from './pages/RaceControl.jsx';
import LapLineTracker from './pages/LapLineTracker.jsx';
import LeaderBoard from './pages/LeaderBoard.jsx';
import NextRace from './pages/NextRace.jsx';
import RaceCountdown from './pages/RaceCountdown.jsx';
import RaceFlag from './pages/RaceFlag.jsx';
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import useRaceUpdates from "./hooks/useRaceUpdates.js";

function App() {
  const { races } = useRaceUpdates();
  
 /*   if (!Array.isArray(races)) {
    return <div>Loading...</div>;
  }  */
  return (
    <Router>
       <div>
        {races.map((race) => (
          <div key={race.id}></div> //{...race.sessionName}
        ))       
        }
      <Routes>
      <Route path="/" element={<HomePage />} />
        <Route path="/race/front-desk" element={<ProtectedRoute Component={FrontDesk} endpoint="/race/front-desk" />} />
        <Route path="/race/race-control" element={<ProtectedRoute Component={RaceControl} endpoint="/race/race-control" />} />
        <Route path="/race/lap-line-tracker" element={<ProtectedRoute Component={LapLineTracker} endpoint="/race/lap-line-tracker" />} />
        <Route path="/leader-board" element={<LeaderBoard />} />
        <Route path="/next-race" element={<NextRace />} />
        <Route path="/race-countdown" element={<RaceCountdown />} />
        <Route path="/race-flag" element={<RaceFlag />} />
      </Routes>
      </div>
    </Router>
  );
}

export default App;
