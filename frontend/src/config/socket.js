//frontend/src/config/socket.js

import { io } from 'socket.io-client';

const socket = io(process.env.REACT_APP_URL || "http://localhost:5000");

export default socket;
