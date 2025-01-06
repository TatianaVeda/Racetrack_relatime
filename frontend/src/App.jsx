import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import FrontDesk from './pages/FrontDesk';
import RaceControl from './pages/RaceControl';
import LapLineTracker from './pages/LapLineTracker';
import LeaderBoard from './pages/LeaderBoard';
import NextRace from './pages/NextRace';
import RaceCountdown from './pages/RaceCountdown';
import RaceFlag from './pages/RaceFlag';

function App() {
  return (
    <Router>
      <Routes>
      <Route path="/" element={<HomePage />} />
        <Route path="/front-desk" element={<FrontDesk />} />
        <Route path="/race-control" element={<RaceControl />} />
        <Route path="/lap-line-tracker" element={<LapLineTracker />} />
        <Route path="/leader-board" element={<LeaderBoard />} />
        <Route path="/next-race" element={<NextRace />} />
        <Route path="/race-countdown" element={<RaceCountdown />} />
        <Route path="/race-flag" element={<RaceFlag />} />
      </Routes>
    </Router>
  );
}

export default App;
