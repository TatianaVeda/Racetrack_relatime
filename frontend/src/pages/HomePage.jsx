
import React from 'react';
import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <div className="home-page">
      <h1>Beachside Racetrack Information System</h1>
      
      <section className="interfaces">
        <h2>Employee Interfaces</h2>
        <div className="interface-links">
          <Link to="/front-desk" className="interface-link">
            <h3>Front Desk</h3>
            <p>Configure race sessions and manage drivers</p>
          </Link>
          
          <Link to="/race-control" className="interface-link">
            <h3>Race Control</h3>
            <p>Start races and control race modes</p>
          </Link>
          
          <Link to="/lap-line-tracker" className="interface-link">
            <h3>Lap-line Tracker</h3>
            <p>Record lap times for cars</p>
          </Link>
        </div>
        
        <h2>Public Displays</h2>
        <div className="interface-links">
          <Link to="/leader-board" className="interface-link">
            <h3>Leader Board</h3>
            <p>View race standings and lap times</p>
          </Link>
          
          <Link to="/next-race" className="interface-link">
            <h3>Next Race</h3>
            <p>See the drivers for the upcoming race</p>
          </Link>
          
          <Link to="/race-countdown" className="interface-link">
            <h3>Race Countdown</h3>
            <p>View the time remaining in the current race</p>
          </Link>
          
          <Link to="/race-flags" className="interface-link">
            <h3>Race Flags</h3>
            <p>See the current race mode</p>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage; 