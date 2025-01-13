// frontend/src/utils/api.js

import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000', // base URL for Axios (or any HTTP client) to send requests to the backend server
  headers: { 'x-access-key': 'xyz789' }, 
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 401) alert('Access key missing.');
      else if (status === 403) alert(`Unauthorized: ${data.error}`);
    } else {
      alert('Network error or server unreachable.');
    }
    return Promise.reject(error);
  }
);

export default api;
