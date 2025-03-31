import axios from 'axios';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';
const api = axios.create({
  baseURL: API_URL,
});
import { getStoredAccessKey } from '../auth/authUtils';
api.interceptors.request.use((config) => {
  const accessKey = getStoredAccessKey();
  if (accessKey) {
    config.headers['x-access-key'] = accessKey;
  } else {
    console.warn("No access key available for API request");
  }
  return config;
});
api.interceptors.response.use( // intercepting the response to handle errors
  (response) => response, // pass the response as is
  (error) => { // handle the error
    if (error.response) { // check if the error is a response error
      const { status, data } = error.response; // extract status and data from the error response
      if (status === 401) alert('Access key missing.'); 
      else if (status === 403) alert(`Unauthorized: ${data.error}`);
    } else {
      alert('Network error or server unreachable.');
    }
    return Promise.reject(error); // reject the promise with the error
  }
);
export default api;
