import React, { useState } from 'react';
import axios from 'axios';

const AccessKeyPrompt = ({ endpoint, onAccessGranted }) => {
  const [accessKey, setAccessKey] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

    // Send the key to the backend for validation
    axios
      .get(`${process.env.REACT_APP_API_URL}${endpoint}`, {
        headers: { 'x-access-key': accessKey },
      })
      .then(() => {
        onAccessGranted(); // Call parent function to grant access
      })
      .catch((error) => {
        setMessage('Access denied. Invalid key.');
        console.error(error);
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
        <button type="submit">Submit</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
};

export default AccessKeyPrompt;
