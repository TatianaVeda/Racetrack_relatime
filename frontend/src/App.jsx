import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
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
      <Switch>
        <Route path="/" exact component={HomePage} />
        <Route path="/front-desk" component={FrontDesk} />
        <Route path="/race-control" component={RaceControl} />
        <Route path="/lap-line-tracker" component={LapLineTracker} />
        <Route path="/leader-board" component={LeaderBoard} />
        <Route path="/next-race" component={NextRace} />
        <Route path="/race-countdown" component={RaceCountdown} />
        <Route path="/race-flag" component={RaceFlag} />
      </Switch>
    </Router>
  );
}

export default App;
