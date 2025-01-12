import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  headers: {
    'x-access-key': process.env.REACT_APP_FRONT_DESK_KEY,
  },
});

export default apiClient;
