import React from 'react';
import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <div>
      <h1>Welcome to the Race Management App!</h1>
      <nav>
        <ul>
          <li>
            <Link to="/front-desk">Front Desk</Link>
          </li>
          <li>
            <Link to="/race-control">Race Control</Link>
          </li>
          <li>
            <Link to="/lap-line-tracker">Lap Line Tracker</Link>
          </li>
          <li>
            <Link to="/leader-board">Leaderboard</Link>
          </li>
          <li>
            <Link to="/next-race">Next Race</Link>
          </li>
          <li>
            <Link to="/race-countdown">Race Countdown</Link>
          </li>
          <li>
            <Link to="/race-flag">Race Flag</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
};

export default HomePage;
