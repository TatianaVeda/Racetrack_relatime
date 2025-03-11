// frontend/src/utils/api.js

import axios from 'axios';

const REACT_APP_API_URL =  process.env.REACT_APP_API_URL || 'http://localhost:8080'; // base URL for Axios (or any HTTP client) to send requests to the backend server;

const api = axios.create({
  baseURL: REACT_APP_API_URL,
});

api.interceptors.request.use((config) => {
  const accessKey = localStorage.getItem("accessKey") || process.env.REACT_APP_FRONT_DESK_KEY || "";
  console.log("Using Access Key:", accessKey);

  if (accessKey) {
    config.headers['x-access-key'] = accessKey;
  } else {
    console.error(" No Access Key Found!");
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

