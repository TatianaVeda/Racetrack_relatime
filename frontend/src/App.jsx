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
  return (
    <Router>
       <div>
        {races.map((race) => (
          <div key={race.id}></div>
        ))       
        }
      <Routes>
      <Route path="/" element={<HomePage />} />
        <Route path="/api/front-desk" element={<ProtectedRoute Component={FrontDesk} endpoint="/api/front-desk" />} />
        <Route path="/api/race-control" element={<ProtectedRoute Component={RaceControl} endpoint="/api/race-control" />} />
        <Route path="/api/lap-line-tracker" element={<ProtectedRoute Component={LapLineTracker} endpoint="/api/lap-line-tracker" />} />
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
