import React, { useState } from 'react';
import axios from 'axios';

const AccessKeyPrompt = ({ endpoint, onAccessGranted }) => {
  const [accessKey, setAccessKey] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);


  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    console.log('Headers Sent:', {
      'x-access-key': accessKey,
    });
    
    console.log('Access Key from Input:', accessKey);
    console.log('API Request URL:', `${apiUrl}${endpoint}`);

    
    axios // sending the key to the backend for validation
      .get(`${apiUrl}${endpoint}`, {
        headers: { 'x-access-key': accessKey },
      })
      .then(() => {
        onAccessGranted(); // call parent function to grant access
      })
      .catch((error) => {
        if (error.response) {
          console.error('Response Error:', error.response.data);
          console.error('Status Code:', error.response.status);
        } else {
          console.error('Error Message:', error.message);
        }
        setMessage('Access denied. Invalid key.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div>
      <h1>Enter Access Key for {endpoint.replace('/', '')}</h1>
      <form onSubmit={handleSubmit}>
        <input
          type="password"
          placeholder="Enter Access Key"
          value={accessKey}
          onChange={(e) => setAccessKey(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit'}
        </button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
};

export default AccessKeyPrompt;
