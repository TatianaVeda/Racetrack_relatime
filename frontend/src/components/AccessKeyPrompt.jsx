import React, { useState } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';
import { clearStoredAccessKey } from '../auth/authUtils';
/**
 * Component for prompting users to enter an access key
 * @param {Object} props Component props
 * @param {string} props.endpoint API endpoint to validate the key against
 * @param {Function} props.onAccessGranted Callback when access is successfully granted
 * @returns {JSX.Element} The AccessKeyPrompt component
 */
const AccessKeyPrompt = ({ endpoint = '', onAccessGranted }) => {
  const [accessKey, setAccessKey] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accessKey.trim()) {
      setError("Please enter a valid access key");
      return;
    }
    setLoading(true);
    setError('');
    setMessage('Validating access key...');
    try {
      clearStoredAccessKey();
      const response = await axios.get(`${apiUrl}${endpoint}`, {
        headers: { 'x-access-key': accessKey }
      });
      if (response.status === 200) {
        setMessage('Access granted!');
        onAccessGranted(accessKey);
      }
    } catch (err) {
      console.error('Error validating access key:', err);
      if (err.response) {
        if (err.response.status === 401) {
          setError('Access key is missing');
        } else if (err.response.status === 403) {
          setError('Invalid access key. Please try again.');
        } else {
          setError(err.response?.data?.error || 'Server error. Please try again.');
        }
      } else if (err.request) {
        setError('No response from server. Please try again later.');
      } else {
        setError('Error sending request. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <div style={{ 
      maxWidth: '400px',
      margin: '100px auto',
      padding: '20px',
      boxShadow: '0 0 10px rgba(0,0,0,0.1)',
      borderRadius: '5px',
      backgroundColor: '#fff',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h2>Access Required</h2>
      <p>Please enter your access key to continue.</p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <input
            type="password"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            placeholder="Enter access key"
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '16px'
            }}
          />
        </div>
        <button 
          type="submit" 
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? 'Validating...' : 'Submit'}
        </button>
      </form>
      {error && (
        <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>
      )}
      {message && (
        <p style={{ color: 'green', marginTop: '10px' }}>{message}</p>
      )}
    </div>
  );
};
AccessKeyPrompt.propTypes = {
  endpoint: PropTypes.string,
  onAccessGranted: PropTypes.func.isRequired
};
export default AccessKeyPrompt;
