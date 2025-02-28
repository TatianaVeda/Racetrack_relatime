import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import FrontDesk from './pages/FrontDesk.jsx';
import RaceControl from './pages/RaceControl.jsx';
import LapLineTracker from './pages/LapLineTracker.jsx';
import LeaderBoard from './pages/LeaderBoard.jsx';
import NextRace from './pages/NextRace.jsx';
import RaceCountdown from './pages/RaceCountdown.jsx';
import RaceFlag from './pages/RaceFlag.jsx';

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
