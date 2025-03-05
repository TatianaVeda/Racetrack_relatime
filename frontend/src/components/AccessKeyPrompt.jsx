//frontend/src/components/AccessKeyPrompt.jsx
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';

const AccessKeyPrompt = ({ endpoint = "", onAccessGranted }) => {
  console.log("Received endpoint in AccessKeyPrompt:", endpoint);
  if (!endpoint) {
    console.error("ERROR: `endpoint` is undefined or missing!");
  }

  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.REACT_APP_URL || "http://localhost:5000";
  console.log("ENV API URL:", process.env.REACT_APP_URL || "http://localhost:5000");
  console.log('Submitted Key:', accessKey);

  if (!accessKey) {
    console.warn("No access key found in localStorage. It might not be set.");
  }

  useEffect(() => {
    console.log("AccessKey loaded from localStorage:", accessKey);
  }, [accessKey]);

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

    axios
      .get(`${API_URL}${endpoint}`, {
        headers: { 'x-access-key': accessKey },
      })
      .then((response) => {
        console.log('Backend Response:', response.data);
        if (response.status === 200) {      
          localStorage.setItem('accessKey', accessKey);
          setMessage(response.data.message);
          onAccessGranted(accessKey);
        } else {
          console.error("Unexpected response format:", response.data);
          setMessage('Access denied. Unexpected response.');
        }
      })
      .catch((error) => {
        console.error('Axios Error:', error);
        setMessage(error.response?.data?.error || "Access denied.");
      })
      .finally(() => {
        setLoading(false);
      });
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
