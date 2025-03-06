//frontend/src/App.jsx

import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import FrontDesk from "./pages/FrontDesk";
import RaceControl from "./pages/RaceControl";
import LapLineTracker from "./pages/LapLineTracker";
import LeaderBoard from "./pages/LeaderBoard";
import NextRace from "./pages/NextRace";
import RaceCountdown from "./pages/RaceCountdown";
import RaceFlag from "./pages/RaceFlag";
import ProtectedRoute from "./components/ProtectedRoute";
import useRaceUpdates from "./hooks/useRaceUpdates";

function App() {
  const { races } = useRaceUpdates();
  return (
    <Router>
      <div>
        {races.map((race) => (
          <div key={race.id}>{race.name}</div>
        ))}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/leader-board" element={<LeaderBoard />} />
          <Route path="/next-race" element={<NextRace />} />
          <Route path="/race-countdown" element={<RaceCountdown />} />
          <Route path="/race-flag" element={<RaceFlag />} />
          <Route path="/api/front-desk" element={<ProtectedRoute Component={FrontDesk} endpoint="/api/front-desk" />} />
          <Route path="/api/race-control" element={<ProtectedRoute Component={RaceControl} endpoint="/api/race-control" />} />
          <Route path="/api/lap-line-tracker" element={<ProtectedRoute Component={LapLineTracker} endpoint="/api/lap-line-tracker" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
