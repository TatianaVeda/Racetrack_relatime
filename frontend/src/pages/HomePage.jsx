//frontend/src/pages/HomePage.jsx

import React, { useState } from 'react';
import { Link, useNavigate  } from 'react-router-dom';
import AccessKeyPrompt from '../components/AccessKeyPrompt';

const HomePage = () => {
  const [selectedPage, setSelectedPage] = useState(null); // Tracks the selected page for access key prompt
  const [accessGranted, setAccessGranted] = useState(false); // Tracks if access has been granted
  const navigate = useNavigate(); // Initialize the navigation hook

  const handleAccessGranted = () => {
    setAccessGranted(true); // When key is correct, grant access
    navigate(selectedPage); // Navigate to the selected page
  };

  const handleAccessDenied = () => {
    setAccessGranted(false); // If access is denied, stay on the page
  };

  const renderAccessPrompt = (page) => {
    console.log("Setting endpoint:", page);
    setSelectedPage(page); // Set selected page to be accessed
    setAccessGranted(false); // Reset access state
  };

  // Render the appropriate access key prompt when the user selects a page
  const renderPage = () => {
    if (selectedPage) {
      return (
        <AccessKeyPrompt
          endpoint={selectedPage}
          onAccessGranted={handleAccessGranted}
          onAccessDenied={handleAccessDenied}
        />
      );
    }

    if (accessGranted) {
      // User has access, render the page link as a navigation option
      return (
        <div>
          <h2>Access Granted!</h2>
          <nav>
            <ul>
              <li><Link to={selectedPage}>Go to {selectedPage.replace('/', '')}</Link></li>
            </ul>
          </nav>
        </div>
      );
    }

    return (
      <div>
        <h1>Welcome to the Race Management App!</h1>
        <nav>
          <ul>
            <li><button onClick={() => renderAccessPrompt('/race/front-desk')}>Front Desk</button></li>
            <li><button onClick={() => renderAccessPrompt('/race/race-control')}>Race Control</button></li>
            <li><button onClick={() => renderAccessPrompt('/race/lap-line-tracker')}>Lap Line Tracker</button></li>
            <li><Link to="/leader-board">Leaderboard</Link></li>
            <li><Link to="/next-race">Next Race</Link></li>
            <li><Link to="/race-countdown">Race Countdown</Link></li>
            <li><Link to="/race-flag">Race Flag</Link></li>
          </ul>
        </nav>
      </div>
    );
  };

  return <div>{renderPage()}</div>;
};

export default HomePage;
