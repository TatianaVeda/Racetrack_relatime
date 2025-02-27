import React, { useState } from 'react';
import axios from 'axios';

const AccessKeyPrompt = ({ endpoint, onAccessGranted }) => {
  const [accessKey, setAccessKey] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
  console.log('API URL:', import.meta.env.VITE_API_URL);
  console.log('Submitted Key:', accessKey);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);  
    console.log('Submitted Key:', accessKey);
    console.log('API URL:', `${API_URL}api/${endpoint}`);

    axios
      .get(`${API_URL}/api${endpoint}`, {
        headers: { 'x-access-key': localStorage.getItem("accessKey") },
      })
      .then((response) => {
        console.log('Backend Response:', response.data);
        if (response.status === 200 && response.data.message) {          
          setMessage(response.data.message);
          localStorage.clear();
          localStorage.setItem('accessKey', "123");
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
