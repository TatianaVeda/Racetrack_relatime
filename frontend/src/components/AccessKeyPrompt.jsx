//frontend/src/components/AccessKeyPrompt.jsx
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';

const AccessKeyPrompt = ({ endpoint, onAccessGranted }) => {
  const [accessKey, setAccessKey] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
  console.log("ENV API URL:", import.meta.env.VITE_API_URL || "http://localhost:5000");
  console.log('Submitted Key:', accessKey);

  useEffect(() => {
    console.log("AccessKey loaded from localStorage:", accessKey);
  }, [accessKey]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!accessKey || accessKey.trim() === "") {
      setMessage("Please enter a valid access key.");
      return;
    }
    console.log("Submitting Access Key:", accessKey);
    setLoading(true);

    localStorage.setItem("accessKey", accessKey);
    onAccessGranted(accessKey);
    
    console.log('API URL:', `${API_URL}${endpoint}`);

    axios
      .get(`${API_URL}${endpoint}`, {
        headers: { 'x-access-key': localStorage.getItem("accessKey") || "" },
      })
      .then((response) => {
        console.log('Backend Response:', response.data);
        if (response.status === 200 && response.data.message) {          
          setMessage(response.data.message);
          //localStorage.clear();
          localStorage.setItem('accessKey', accessKey);
        } else {
          setMessage('Access denied. Unexpected response.');
        }
      })
      .catch((error) => {
        console.error('Axios Error:', error);  
        if (error.response) {
          setMessage(`Access denied. ${error.response.data?.error || 'Unknown error.'}`);
        } else if (error.request) {
          setMessage('Access denied. No response from the server.');
        } else {
          setMessage('Access denied. Request error.');
        }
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

AccessKeyPrompt.propTypes = {
  endpoint: PropTypes.string.isRequired, // Must be a string and required
  onAccessGranted: PropTypes.func.isRequired, // Must be a function and required
};

export default AccessKeyPrompt;
