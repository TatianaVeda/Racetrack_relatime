//apiClient.js

import axios from 'axios';

const apiClient = axios.create({ // create an Axios instance
  baseURL: import.meta.env.VITE_API_URL  || 'http://localhost:5000', // send requests to the backend server
  // headers: { 
  //   'x-access-key': localStorage.getItem("accessKey"), // send the access key
  // },
});

export default apiClient;
