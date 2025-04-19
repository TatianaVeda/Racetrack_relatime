import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Import components
import ProtectedRoute from './components/ProtectedRoute';

// Import pages
import HomePage from './pages/HomePage';
import FrontDesk from './pages/FrontDesk';
import RaceControl from './pages/RaceControl';
import LapLineTracker from './pages/LapLineTracker';
import LeaderBoard from './pages/LeaderBoard';
import NextRace from './pages/NextRace';
import RaceCountdown from './pages/RaceCountdown';
import RaceFlag from './pages/RaceFlag';
import ErrorBoundary from './ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/leader-board" element={<LeaderBoard />} />
            <Route path="/next-race" element={<NextRace />} />
            <Route path="/race-countdown" element={<RaceCountdown />} />
            <Route path="/race-flags" element={<RaceFlag />} />
            
            {/* Protected Routes */}
            <Route 
              path="/front-desk" 
              element={
                <ProtectedRoute 
                  element={<FrontDesk />} 
                  role="receptionist" 
                />
              } 
            />
            <Route 
              path="/race-control" 
              element={
                <ProtectedRoute 
                  element={<RaceControl />} 
                  role="safety" 
                />
              } 
            />
            <Route 
              path="/lap-line-tracker" 
              element={
                <ProtectedRoute 
                  element={<LapLineTracker />} 
                  role="observer" 
                />
              } 
            />
            
            {/* Redirect any unknown routes to the home page */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App; 