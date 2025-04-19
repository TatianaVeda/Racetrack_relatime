import React, { useState } from 'react';
import { initSocket } from '../config/socket';

const AccessKeyPrompt = ({ role, onAuthenticated }) => {
  const [accessKey, setAccessKey] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState(''); // Hidden username for accessibility

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      console.log(`Authenticating with role: ${role}, key: ${accessKey}`);
      const socket = initSocket(role, accessKey);
      
      // Listen for connection error
      socket.on('connect_error', (err) => {
        console.error('Connection error:', err);
        setError(`Authentication failed: ${err.message}`);
        setIsLoading(false);
      });

      // Listen for successful connection
      socket.on('connect', () => {
        console.log('Socket connection successful!');
        // Wait a moment to ensure connect_error doesn't fire right after
        setTimeout(() => {
          if (socket.connected) {
            console.log('Calling onAuthenticated callback...');
            onAuthenticated(socket);
          }
          setIsLoading(false);
        }, 500);
      });
      
      // Add a general error handler
      socket.on('error', (err) => {
        console.error('Socket error:', err);
        setError(`Socket error: ${err.message || 'Unknown error'}`);
        setIsLoading(false);
      });
    } catch (err) {
      console.error('Error initializing socket:', err);
      setError(`Error: ${err.message}`);
      setIsLoading(false);
    }
  };

  // For debugging - hard-coded keys based on role
  const getHintKey = () => {
    switch(role) {
      case 'receptionist': return '123';
      case 'observer': return '456';
      case 'safety': return '789';
      default: return '';
    }
  };

  return (
    <div className="access-key-prompt">
      <h2>Enter Access Key for {role}</h2>
      <p>This interface requires authentication.</p>
      <p className="hint"><small>Hint: Use "{getHintKey()}" for this demo</small></p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="accessKey">Access Key:</label>
          <input
            type="password"
            id="accessKey"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        
        {error && <div className="error-message">{error}</div>}
        
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Authenticating...' : 'Submit'}
        </button>
      </form>
    </div>
  );
};

export default AccessKeyPrompt; 