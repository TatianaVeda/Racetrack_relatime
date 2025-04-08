
//frontend/src/components/AccessKeyPrompt.jsx
import React, { useState, useEffect } from 'react';
//import axios from 'axios';
import PropTypes from 'prop-types';


const AccessKeyPrompt = ({ endpoint = '', onAccessGranted }) => {
  console.log("Received endpoint in AccessKeyPrompt:", endpoint);
    if (!endpoint) {
      console.error("ERROR: `endpoint` is undefined or missing!");
    }
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") ||'');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!accessKey.trim()) {
      setMessage("Please enter a valid access key.");
      console.error("Access Key is missing!");
      return;
    }
    console.log("Submitting Access Key:", accessKey);
    setLoading(true);
    localStorage.setItem("accessKey", accessKey);
    console.log("Access Key Stored in localStorage:", localStorage.getItem("accessKey"));
    onAccessGranted(accessKey);
      }; 
    
  return (
    <div>
      <h1>Enter Access Key for {endpoint ? endpoint.replace('/', '') : "Unknown Endpoint"}</h1>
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

AccessKeyPrompt.propTypes = {
  endpoint: PropTypes.string.isRequired, 
  onAccessGranted: PropTypes.func.isRequired,
};

export default AccessKeyPrompt;
