//frontend/src/App.jsx

import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import FrontDesk from './pages/FrontDesk';
import RaceControl from './pages/RaceControl';
import LapLineTracker from './pages/LapLineTracker';
import LeaderBoard from './pages/LeaderBoard';
import NextRace from './pages/NextRace';
import RaceCountdown from './pages/RaceCountdown';
import RaceFlag from './pages/RaceFlag';
import ProtectedRoute from "./components/ProtectedRoute";
import useRaceUpdates from "./hooks/useRaceUpdates";

function App() {
  const { races } = useRaceUpdates();
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      console.log("Loaded accessKey:", localStorage.getItem("accessKey"));
    } catch (err) {
      console.error("Error loading accessKey:", err);
      setError("An error occurred while loading data.");
    }
  }, []);

  if (error) {
    return <h1 style={{ color: "red" }}>⚠ Error: {error}</h1>;
  }
  
  return (
    <Router>
      <div>
        <div>
          {races.map((race) => (
            <div key={race.id}>{race.name}</div>
          ))}
        </div>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/leader-board" element={<LeaderBoard />} />
        <Route path="/next-race" element={<NextRace />} />
        <Route path="/race-countdown" element={<RaceCountdown />} />
        <Route path="/race-flag" element={<RaceFlag />} />
        <Route path="/front-desk" element={<ProtectedRoute element={FrontDesk} endpoint="/front-desk" />} />
        <Route path="/race-control" element={<ProtectedRoute element={RaceControl} endpoint="/race-control" />} />
        <Route path="/lap-line-tracker" element={<ProtectedRoute element={LapLineTracker} endpoint="/lap-line-tracker" />} />
      </Routes>
      </div>
    </Router>
  );
}

export default App;
