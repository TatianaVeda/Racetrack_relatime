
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

 /*  const apiUrl = 'http://localhost:5000';
  console.log('Loaded API URL:', process.env.REACT_APP_API_URL); 
  console.log('Submitted Key:', accessKey);
 */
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
    
    /* console.log('Submitted Key:', accessKey);
    console.log('API URL:', `${apiUrl}${endpoint}`);
    axios
      .get(`${apiUrl}${endpoint}`, {
        headers: { 'x-access-key': accessKey },
      })
      .then((response) => {
        console.log('Backend Response:', response.data);
        if (response.status === 200 && response.data.message) {          
          setMessage(response.data.message);
          onAccessGranted();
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
  };*/
  //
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
