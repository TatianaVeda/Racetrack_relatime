// frontend/src/utils/api.mjs

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
console.log("API_URL:", API_URL);

const api = axios.create({
  baseURL: API_URL,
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