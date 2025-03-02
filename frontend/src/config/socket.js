//frontend/src/config/socket.js

import { io } from "socket.io-client";

const socket = io(process.env.REACT_APP_API_URL, { 
  transports: ["websocket", "polling" ],
  withCredentials: true,
});

console.log('API URL:', process.env.REACT_APP_API_URL);
export default socket;