//apiClient.js

import axios from 'axios';

const apiClient = axios.create({ // create an Axios instance
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000', // send requests to the backend server
   //headers: { 
    // 'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY, // send the access key
   //},
});

export default apiClient;
